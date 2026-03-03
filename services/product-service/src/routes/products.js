const router = require('express').Router();
const Product = require('../models/Product');

const CACHE_TTL = 300; // 5 minutes

// GET /api/products — list with filters, search, pagination
router.get('/', async (req, res) => {
  try {
    const {
      page = 1, limit = 12, sort = '-createdAt',
      category, brand, minPrice, maxPrice, rating,
      search, featured, inStock
    } = req.query;

    const filter = { isActive: true };
    if (category) filter.category = category;
    if (brand) filter.brand = brand;
    if (minPrice || maxPrice) filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    if (rating) filter['ratings.average'] = { $gte: parseFloat(rating) };
    if (featured === 'true') filter.isFeatured = true;
    if (inStock === 'true') filter.stock = { $gt: 0 };
    if (search) filter.$text = { $search: search };

    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .select('-reviews'),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      pagination: { total, page: +page, limit: +limit, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/featured
router.get('/featured', async (req, res) => {
  const redis = req.app.locals.redis;
  const cacheKey = 'products:featured';
  try {
    const cached = await redis.get(cacheKey).catch(() => null);
    if (cached) return res.json(JSON.parse(cached));

    const products = await Product.find({ isActive: true, isFeatured: true })
      .sort('-ratings.average')
      .limit(8)
      .select('-reviews');

    await redis.setEx(cacheKey, CACHE_TTL, JSON.stringify(products)).catch(() => {});
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch featured products' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findOne({
      $or: [{ _id: req.params.id.match(/^[0-9a-f]{24}$/) ? req.params.id : null }, { slug: req.params.id }],
      isActive: true,
    });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// POST /api/products/:id/reviews
router.post('/:id/reviews', async (req, res) => {
  const userId = req.headers['x-user-id'];
  const userName = req.headers['x-user-email'];
  if (!userId) return res.status(401).json({ error: 'Authentication required' });

  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating 1-5 required' });

  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    const existingReview = product.reviews.find(r => r.userId === userId);
    if (existingReview) return res.status(409).json({ error: 'You already reviewed this product' });

    product.reviews.push({ userId, userName, rating, comment });

    const total = product.reviews.reduce((sum, r) => sum + r.rating, 0);
    product.ratings.average = Math.round((total / product.reviews.length) * 10) / 10;
    product.ratings.count = product.reviews.length;

    await product.save();
    res.status(201).json({ message: 'Review added', ratings: product.ratings });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add review' });
  }
});

module.exports = router;
