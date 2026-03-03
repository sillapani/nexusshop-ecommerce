require('dotenv').config();
require('express-async-errors');
const express = require('express');
const { Pool } = require('pg');
const amqp = require('amqplib');
const morgan = require('morgan');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());
app.use(morgan('combined'));

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let channel;

async function connectRabbitMQ() {
  try {
    const conn = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await conn.createChannel();
    await channel.assertExchange('payment_events', 'topic', { durable: true });
    console.log('RabbitMQ connected (payment service)');
  } catch { setTimeout(connectRabbitMQ, 5000); }
}
connectRabbitMQ();

// Mock card validation
const validateCard = (cardNumber) => {
  const num = cardNumber.replace(/\s/g, '');
  // Luhn algorithm
  let sum = 0;
  let isEven = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let digit = parseInt(num[i]);
    if (isEven) { digit *= 2; if (digit > 9) digit -= 9; }
    sum += digit;
    isEven = !isEven;
  }
  return sum % 10 === 0;
};

// Process payment
app.post('/process', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const { orderId, amount, currency = 'USD', paymentMethod, cardDetails } = req.body;
  if (!orderId || !amount) return res.status(400).json({ error: 'orderId and amount required' });

  // Mock processing delay
  await new Promise(r => setTimeout(r, 800 + Math.random() * 400));

  // Simulate validation
  let success = Math.random() < parseFloat(process.env.PAYMENT_SUCCESS_RATE || '0.95');

  // Force fail for test cards
  if (cardDetails?.cardNumber?.replace(/\s/g, '') === '4000000000000002') success = false;

  const transactionId = `TXN-${uuidv4().toUpperCase()}`;
  const status = success ? 'success' : 'failed';

  // Save transaction
  await pool.query(
    `INSERT INTO payments (order_id, user_id, amount, currency, payment_method, status, transaction_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [orderId, userId, amount, currency, paymentMethod, status, transactionId]
  );

  // Publish result event
  if (channel) {
    channel.publish('payment_events', `payment.${status}`, Buffer.from(JSON.stringify({
      orderId, userId, amount, currency, transactionId, status
    })));
  }

  if (success) {
    res.json({ success: true, transactionId, status: 'success', message: 'Payment processed successfully' });
  } else {
    res.status(402).json({ success: false, status: 'failed', message: 'Payment declined. Please try a different payment method.' });
  }
});

// Get payment history
app.get('/history', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const result = await pool.query(
    'SELECT * FROM payments WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20',
    [userId]
  );
  res.json(result.rows);
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'payment' }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3005;
app.listen(PORT, () => console.log(`Payment Service running on port ${PORT}`));
