require('dotenv').config();
require('express-async-errors');
const express = require('express');
const { Pool } = require('pg');
const { createClient } = require('redis');
const amqp = require('amqplib');
const morgan = require('morgan');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());
app.use(morgan('combined'));

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const redis = createClient({ url: process.env.REDIS_URL });
redis.connect().catch(console.error);

let channel;
async function connectRabbitMQ() {
  try {
    const conn = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await conn.createChannel();
    await channel.assertExchange('order_events', 'topic', { durable: true });
    // Listen for payment events
    const q = await channel.assertQueue('order_payment_results', { durable: true });
    await channel.bindQueue(q.queue, 'payment_events', 'payment.*');
    channel.consume(q.queue, async (msg) => {
      if (!msg) return;
      const event = JSON.parse(msg.content.toString());
      const { orderId, status } = event;
      if (status === 'success') {
        await pool.query("UPDATE orders SET status='processing', updated_at=NOW() WHERE id=$1", [orderId]);
      } else {
        await pool.query("UPDATE orders SET status='payment_failed', updated_at=NOW() WHERE id=$1", [orderId]);
      }
      channel.ack(msg);
    });
    console.log('RabbitMQ connected (order service)');
  } catch { setTimeout(connectRabbitMQ, 5000); }
}
connectRabbitMQ();

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'payment_failed'];

// Create order
app.post('/', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const { items, shippingAddress, paymentMethod, subtotal, tax, shipping, total } = req.body;
  if (!items?.length) return res.status(400).json({ error: 'Order must have items' });

  const orderNumber = `ORD-${Date.now()}-${uuidv4().slice(0,6).toUpperCase()}`;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, order_number, status, subtotal, tax, shipping_cost, total,
       shipping_address, payment_method) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [userId, orderNumber, 'pending', subtotal, tax, shipping, total,
       JSON.stringify(shippingAddress), paymentMethod]
    );
    const order = orderResult.rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, name, price, quantity, thumbnail)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [order.id, item.productId, item.name, item.price, item.quantity, item.thumbnail]
      );
    }
    await client.query('COMMIT');

    // Publish order created event
    if (channel) {
      channel.publish('order_events', 'order.created', Buffer.from(JSON.stringify({
        orderId: order.id, orderNumber, userId, total, items
      })));
    }

    res.status(201).json({ ...order, items });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// Get user orders
app.get('/', async (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const { page = 1, limit = 10 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const [orders, count] = await Promise.all([
    pool.query(
      `SELECT o.*, json_agg(oi.*) as items FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1 GROUP BY o.id ORDER BY o.created_at DESC LIMIT $2 OFFSET $3`,
      [userId, parseInt(limit), offset]
    ),
    pool.query('SELECT COUNT(*) FROM orders WHERE user_id = $1', [userId])
  ]);

  res.json({
    orders: orders.rows,
    pagination: { page: parseInt(page), limit: parseInt(limit), total: parseInt(count.rows[0].count) }
  });
});

// Get single order
app.get('/:id', async (req, res) => {
  const userId = req.headers['x-user-id'];
  const userRole = req.headers['x-user-role'];
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const result = await pool.query(
    `SELECT o.*, json_agg(oi.*) as items FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.id = $1 GROUP BY o.id`,
    [req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
  const order = result.rows[0];
  if (order.user_id !== userId && userRole !== 'admin') return res.status(403).json({ error: 'Access denied' });

  res.json(order);
});

// Cancel order
app.put('/:id/cancel', async (req, res) => {
  const userId = req.headers['x-user-id'];
  const result = await pool.query(
    `UPDATE orders SET status='cancelled', updated_at=NOW()
     WHERE id=$1 AND user_id=$2 AND status IN ('pending') RETURNING *`,
    [req.params.id, userId]
  );
  if (!result.rows.length) return res.status(400).json({ error: 'Order cannot be cancelled' });
  if (channel) channel.publish('order_events', 'order.cancelled', Buffer.from(JSON.stringify({ orderId: req.params.id, userId })));
  res.json(result.rows[0]);
});

// ADMIN: Update order status
app.put('/admin/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  const result = await pool.query(
    'UPDATE orders SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING *',
    [status, req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Order not found' });
  if (channel) channel.publish('order_events', 'order.status_updated', Buffer.from(JSON.stringify({ orderId: req.params.id, status })));
  res.json(result.rows[0]);
});

// ADMIN: Get all orders
app.get('/admin/all', async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = status ? `WHERE o.status = '${status}'` : '';
  const orders = await pool.query(
    `SELECT o.*, json_agg(oi.*) as items FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ${where} GROUP BY o.id ORDER BY o.created_at DESC LIMIT $1 OFFSET $2`,
    [parseInt(limit), offset]
  );
  const count = await pool.query(`SELECT COUNT(*) FROM orders ${where}`);
  res.json({ orders: orders.rows, total: parseInt(count.rows[0].count) });
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'orders' }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => console.log(`Order Service running on port ${PORT}`));
