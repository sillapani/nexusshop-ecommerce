require('dotenv').config();
require('express-async-errors');
const express = require('express');
const mongoose = require('mongoose');
const { createClient } = require('redis');
const amqp = require('amqplib');
const axios = require('axios');
const morgan = require('morgan');

const app = express();
app.use(express.json());
app.use(morgan('combined'));

mongoose.connect(process.env.MONGODB_URL).then(() => console.log('MongoDB connected'));

const redis = createClient({ url: process.env.REDIS_URL });
redis.connect().catch(console.error);

let channel;
async function connectRabbitMQ() {
  try {
    const conn = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await conn.createChannel();
    await channel.assertExchange('cart_events', 'topic', { durable: true });
  } catch { setTimeout(connectRabbitMQ, 5000); }
}
connectRabbitMQ();

// Schemas
const cartItemSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  name: String,
  price: Number,
  thumbnail: String,
  quantity: { type: Number, default: 1, min: 1 },
  addedAt: { type: Date, default: Date.now }
});

const cartSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  items: [cartItemSchema],
  updatedAt: { type: Date, default: Date.now }
});

const wishlistSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  items: [{
    productId: String,
    name: String,
    price: Number,
    thumbnail: String,
    addedAt: { type: Date, default: Date.now }
  }]
});

const Cart = mongoose.model('Cart', cartSchema);
const Wishlist = mongoose.model('Wishlist', wishlistSchema);

const getCart = async (userId) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) cart = await Cart.create({ userId, items: [] });
  return cart;
};

const computeTotals = (items) => {
  const subtotal = items.reduce((s, item) => s + item.price * item.quantity, 0);
  const shipping = subtotal > 50 ? 0 : 9.99;
  const tax = subtotal * 0.1;
  return { subtotal: +subtotal.toFixed(2), shipping, tax: +tax.toFixed(2), total: +(subtotal + shipping + tax).toFixed(2), itemCount: items.reduce((s, i) => s + i.quantity, 0) };
};

// CART ROUTES
app.get('/', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const cart = await getCart(userId);
  res.json({ items: cart.items, ...computeTotals(cart.items) });
});

app.post('/items', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const { productId, quantity = 1 } = req.body;

  // Fetch product details
  let productData = { productId, name: 'Product', price: 0, thumbnail: '' };
  try {
    const resp = await axios.get(`${process.env.PRODUCT_SERVICE_URL}/${productId}`, { timeout: 3000 });
    const p = resp.data;
    productData = { productId, name: p.name, price: p.price, thumbnail: p.thumbnail };
  } catch {}

  const cart = await getCart(userId);
  const existing = cart.items.find(i => i.productId === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.items.push({ ...productData, quantity });
  }
  cart.updatedAt = new Date();
  await cart.save();

  // Publish event for real-time sync
  if (channel) channel.publish('cart_events', 'cart.updated', Buffer.from(JSON.stringify({ userId, action: 'add', productId })));

  res.json({ items: cart.items, ...computeTotals(cart.items) });
});

app.put('/items/:productId', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const { quantity } = req.body;

  const cart = await getCart(userId);
  if (quantity <= 0) {
    cart.items = cart.items.filter(i => i.productId !== req.params.productId);
  } else {
    const item = cart.items.find(i => i.productId === req.params.productId);
    if (item) item.quantity = quantity;
  }
  cart.updatedAt = new Date();
  await cart.save();
  res.json({ items: cart.items, ...computeTotals(cart.items) });
});

app.delete('/items/:productId', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const cart = await getCart(userId);
  cart.items = cart.items.filter(i => i.productId !== req.params.productId);
  cart.updatedAt = new Date();
  await cart.save();
  res.json({ items: cart.items, ...computeTotals(cart.items) });
});

app.delete('/', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  await Cart.findOneAndUpdate({ userId }, { items: [], updatedAt: new Date() });
  res.json({ message: 'Cart cleared' });
});

// WISHLIST ROUTES
app.get('/wishlist', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const wishlist = await Wishlist.findOne({ userId }) || { items: [] };
  res.json(wishlist);
});

app.post('/wishlist', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const { productId } = req.body;

  let productData = { productId };
  try {
    const resp = await axios.get(`${process.env.PRODUCT_SERVICE_URL}/${productId}`, { timeout: 3000 });
    const p = resp.data;
    productData = { productId, name: p.name, price: p.price, thumbnail: p.thumbnail };
  } catch {}

  let wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) wishlist = await Wishlist.create({ userId, items: [] });
  if (!wishlist.items.find(i => i.productId === productId)) {
    wishlist.items.push(productData);
    await wishlist.save();
  }
  res.json(wishlist);
});

app.delete('/wishlist/:productId', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  await Wishlist.findOneAndUpdate({ userId }, { $pull: { items: { productId: req.params.productId } } });
  const wishlist = await Wishlist.findOne({ userId }) || { items: [] };
  res.json(wishlist);
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'cart' }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, () => console.log(`Cart Service running on port ${PORT}`));
