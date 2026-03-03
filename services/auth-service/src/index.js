require('dotenv').config();
require('express-async-errors');
const express = require('express');
const morgan = require('morgan');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createClient } = require('redis');
const amqp = require('amqplib');
const { body, validationResult } = require('express-validator');

const app = express();
app.use(express.json());
app.use(morgan('combined'));

// DB Pool
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Redis
const redis = createClient({ url: process.env.REDIS_URL });
redis.connect().catch(console.error);

// RabbitMQ
let channel;
async function connectRabbitMQ() {
  try {
    const conn = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await conn.createChannel();
    await channel.assertExchange('user_events', 'topic', { durable: true });
    console.log('RabbitMQ connected');
  } catch (err) {
    console.error('RabbitMQ connection failed, retrying in 5s...', err.message);
    setTimeout(connectRabbitMQ, 5000);
  }
}
connectRabbitMQ();

const publishEvent = (routingKey, data) => {
  if (channel) {
    channel.publish('user_events', routingKey, Buffer.from(JSON.stringify(data)));
  }
};

// Token helpers
const generateTokens = (user) => {
  const payload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
  const refreshToken = jwt.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN });
  return { accessToken, refreshToken };
};

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
};

// Routes
// Register
app.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().notEmpty(),
], validate, async (req, res) => {
  const { email, password, name } = req.body;
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length) return res.status(409).json({ error: 'Email already registered' });

  const hashedPassword = await bcrypt.hash(password, 12);
  const result = await pool.query(
    'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role, created_at',
    [email, hashedPassword, name, 'customer']
  );
  const user = result.rows[0];
  const tokens = generateTokens(user);

  // Store refresh token
  await redis.setEx(`refresh:${user.id}:${tokens.refreshToken}`, 7 * 24 * 3600, user.id.toString());

  publishEvent('user.registered', { userId: user.id, email: user.email, name: user.name });

  res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, ...tokens });
});

// Login
app.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], validate, async (req, res) => {
  const { email, password } = req.body;
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const tokens = generateTokens(user);
  await redis.setEx(`refresh:${user.id}:${tokens.refreshToken}`, 7 * 24 * 3600, user.id.toString());

  publishEvent('user.logged_in', { userId: user.id, email: user.email });

  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
    ...tokens
  });
});

// Refresh token
app.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });

  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }

  const stored = await redis.get(`refresh:${payload.userId}:${refreshToken}`);
  if (!stored) return res.status(401).json({ error: 'Refresh token expired or revoked' });

  const result = await pool.query('SELECT * FROM users WHERE id = $1', [payload.userId]);
  if (!result.rows.length) return res.status(401).json({ error: 'User not found' });

  const user = result.rows[0];
  // Rotate refresh token
  await redis.del(`refresh:${payload.userId}:${refreshToken}`);
  const tokens = generateTokens(user);
  await redis.setEx(`refresh:${user.id}:${tokens.refreshToken}`, 7 * 24 * 3600, user.id.toString());

  res.json(tokens);
});

// Logout
app.post('/logout', async (req, res) => {
  const { refreshToken } = req.body;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const accessToken = authHeader.split(' ')[1];
    // Blacklist access token for remaining TTL
    try {
      const decoded = jwt.decode(accessToken);
      const ttl = decoded.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) await redis.setEx(`blacklist:${accessToken}`, ttl, '1');
    } catch {}
  }
  if (refreshToken) {
    try {
      const payload = jwt.decode(refreshToken);
      if (payload?.userId) await redis.del(`refresh:${payload.userId}:${refreshToken}`);
    } catch {}
  }
  res.json({ message: 'Logged out successfully' });
});

// Get profile
app.get('/profile', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const result = await pool.query(
    'SELECT id, email, name, role, created_at, phone, address FROM users WHERE id = $1',
    [userId]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'User not found' });
  res.json(result.rows[0]);
});

// Update profile
app.put('/profile', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const { name, phone, address } = req.body;
  const result = await pool.query(
    'UPDATE users SET name=$1, phone=$2, address=$3, updated_at=NOW() WHERE id=$4 RETURNING id,email,name,role,phone,address',
    [name, phone, JSON.stringify(address), userId]
  );
  res.json(result.rows[0]);
});

// Health
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'auth' }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Auth Service running on port ${PORT}`));
