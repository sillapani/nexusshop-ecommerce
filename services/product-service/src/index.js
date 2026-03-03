require('dotenv').config();
require('express-async-errors');
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const { createClient } = require('redis');
const amqp = require('amqplib');

const app = express();
app.use(express.json());
app.use(morgan('combined'));

// MongoDB connection
mongoose.connect(process.env.MONGODB_URL).then(() => console.log('MongoDB connected'));

// Redis
const redis = createClient({ url: process.env.REDIS_URL });
redis.connect().catch(console.error);

// RabbitMQ
let channel;
async function connectRabbitMQ() {
  try {
    const conn = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await conn.createChannel();
    await channel.assertExchange('product_events', 'topic', { durable: true });
  } catch (err) {
    setTimeout(connectRabbitMQ, 5000);
  }
}
connectRabbitMQ();

// Schemas
const productSchema = new mongoose.Schema({
  name: { type: String, required: true, index: 'text' },
  description: { type: String, index: 'text' },
  price: { type: Number, required: true, min: 0 },
  originalPrice: Number,
  category: { type: String, required: true, index: true },
  subcategory: String,
  images: [String],
  thumbnail: String,
  stock: { type: Number, default: 0 },
  sku: { type: String, unique: true },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  tags: [String],
  specs: mongoose.Schema.Types.Mixed,
  featured: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
}, { timestamps: true });

productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ price: 1 });
productSchema.index({ rating: -1 });

const reviewSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  userId: { type: String, required: true },
  userName: String,
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: String,
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);
const Review = mongoose.model('Review', reviewSchema);

// Cache helper
const cacheGet = async (key) => { try { const v = await redis.get(key); return v ? JSON.parse(v) : null; } catch { return null; } };
const cacheSet = async (key, data, ttl = 300) => { try { await redis.setEx(key, ttl, JSON.stringify(data)); } catch {} };
const cacheInvalidate = async (pattern) => { try { const keys = await redis.keys(pattern); if (keys.length) await redis.del(keys); } catch {} };

// PUBLIC ROUTES
// List products with filters
app.get('/', async (req, res) => {
  const { category, minPrice, maxPrice, minRating, search, sort = 'createdAt', order = 'desc',
          page = 1, limit = 20, featured } = req.query;

  const cacheKey = `products:list:${JSON.stringify(req.query)}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return res.json(cached);

  const filter = { active: true };
  if (category) filter.category = category;
  if (featured === 'true') filter.featured = true;
  if (minPrice || maxPrice) filter.price = {};
  if (minPrice) filter.price.$gte = parseFloat(minPrice);
  if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
  if (minRating) filter.rating = { $gte: parseFloat(minRating) };
  if (search) filter.$text = { $search: search };

  const sortObj = { [sort]: order === 'asc' ? 1 : -1 };
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortObj).skip(skip).limit(parseInt(limit)).lean(),
    Product.countDocuments(filter)
  ]);

  const result = {
    products,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) }
  };

  await cacheSet(cacheKey, result, 120);
  res.json(result);
});

// Get categories
app.get('/categories', async (req, res) => {
  const cached = await cacheGet('products:categories');
  if (cached) return res.json(cached);
  const cats = await Product.distinct('category', { active: true });
  await cacheSet('products:categories', cats, 3600);
  res.json(cats);
});

// Get single product
app.get('/:id', async (req, res) => {
  const cached = await cacheGet(`product:${req.params.id}`);
  if (cached) return res.json(cached);

  const product = await Product.findById(req.params.id).lean();
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const reviews = await Review.find({ productId: req.params.id }).sort({ createdAt: -1 }).limit(10).lean();
  const result = { ...product, reviews };
  await cacheSet(`product:${req.params.id}`, result, 300);
  res.json(result);
});

// Get product reviews
app.get('/:id/reviews', async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [reviews, total] = await Promise.all([
    Review.find({ productId: req.params.id }).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
    Review.countDocuments({ productId: req.params.id })
  ]);
  res.json({ reviews, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
});

// Add review
app.post('/:id/reviews', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { rating, comment, userName } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const review = await Review.create({ productId: req.params.id, userId, userName, rating, comment });

  // Update product rating
  const allReviews = await Review.find({ productId: req.params.id });
  const avgRating = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
  await Product.findByIdAndUpdate(req.params.id, { rating: Math.round(avgRating * 10) / 10, reviewCount: allReviews.length });
  await cacheInvalidate(`product:${req.params.id}*`);

  res.status(201).json(review);
});

// ADMIN ROUTES
app.post('/admin', async (req, res) => {
  const product = await Product.create(req.body);
  await cacheInvalidate('products:*');
  if (channel) channel.publish('product_events', 'product.created', Buffer.from(JSON.stringify({ productId: product._id })));
  res.status(201).json(product);
});

app.put('/admin/:id', async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!product) return res.status(404).json({ error: 'Product not found' });
  await cacheInvalidate(`product:${req.params.id}*`);
  await cacheInvalidate('products:*');
  res.json(product);
});

app.delete('/admin/:id', async (req, res) => {
  await Product.findByIdAndUpdate(req.params.id, { active: false });
  await cacheInvalidate(`product:${req.params.id}*`);
  await cacheInvalidate('products:*');
  res.json({ message: 'Product deactivated' });
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'products' }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log(`Product Service running on port ${PORT}`));
