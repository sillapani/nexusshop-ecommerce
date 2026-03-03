require('dotenv').config();
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const { createClient } = require('redis');
const jwt = require('jsonwebtoken');

const app = express();
app.set('trust proxy', 1);

// Redis client
const redisClient = createClient({ url: process.env.REDIS_URL });
redisClient.connect().catch(console.error);

// Middleware
app.use(helmet());
app.use(cors({ origin: '*', credentials: true }));
app.use(morgan('combined'));
app.use(express.json());

// Rate limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many auth attempts, please try again later.' }
});

app.use(generalLimiter);

// JWT Auth middleware
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }
  const token = authHeader.split(' ')[1];
  try {
    // Check token blacklist in Redis
    const blacklisted = await redisClient.get(`blacklist:${token}`);
    if (blacklisted) return res.status(401).json({ error: 'Token has been revoked' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    req.headers['x-user-id'] = payload.userId;
    req.headers['x-user-role'] = payload.role;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Proxy options factory
const proxyOpts = (target, pathRewrite) => ({
  target,
  changeOrigin: true,
  pathRewrite,
  on: {
    error: (err, req, res) => {
      console.error(`Proxy error to ${target}:`, err.message);
      res.status(502).json({ error: 'Service temporarily unavailable' });
    }
  }
});

// Routes
// Auth - public + rate limited
app.use('/auth', authLimiter, createProxyMiddleware(proxyOpts(
  process.env.AUTH_SERVICE_URL, { '^/auth': '' }
)));

// Products - public reads, protected writes
app.use('/products', (req, res, next) => {
  if (['GET', 'HEAD'].includes(req.method)) return next();
  return authenticate(req, res, next);
}, createProxyMiddleware(proxyOpts(process.env.PRODUCT_SERVICE_URL, { '^/products': '' })));

// Admin products - protected
app.use('/admin/products', authenticate, requireAdmin,
  createProxyMiddleware(proxyOpts(process.env.PRODUCT_SERVICE_URL, { '^/admin/products': '/admin' })));

// Admin orders - protected
app.use('/admin/orders', authenticate, requireAdmin,
  createProxyMiddleware(proxyOpts(process.env.ORDER_SERVICE_URL, { '^/admin/orders': '/admin' })));

// Cart - protected
app.use('/cart', authenticate, createProxyMiddleware(
  proxyOpts(process.env.CART_SERVICE_URL, { '^/cart': '' })));

// Orders - protected
app.use('/orders', authenticate, createProxyMiddleware(
  proxyOpts(process.env.ORDER_SERVICE_URL, { '^/orders': '' })));

// Payments - protected
app.use('/payments', authenticate, createProxyMiddleware(
  proxyOpts(process.env.PAYMENT_SERVICE_URL, { '^/payments': '' })));

// Health
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-gateway', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API Gateway running on port ${PORT}`));
