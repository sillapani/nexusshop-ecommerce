require('dotenv').config();
const express = require('express');
const amqp = require('amqplib');
const nodemailer = require('nodemailer');
const morgan = require('morgan');

const app = express();
app.use(express.json());
app.use(morgan('combined'));

// Mock email transporter (logs to console in dev)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT),
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});

const sendEmail = async (to, subject, html) => {
  console.log(`[EMAIL] To: ${to} | Subject: ${subject}`);
  // In production: await transporter.sendMail({ from: process.env.FROM_EMAIL, to, subject, html });
};

const emailTemplates = {
  'user.registered': (data) => ({
    subject: '🎉 Welcome to NexusShop!',
    html: `<h1>Welcome, ${data.name}!</h1><p>Your account has been created.</p>`
  }),
  'order.created': (data) => ({
    subject: `Order Confirmed: ${data.orderNumber}`,
    html: `<h1>Order Confirmed!</h1><p>Order ${data.orderNumber} for $${data.total} is being processed.</p>`
  }),
  'payment.success': (data) => ({
    subject: `Payment Received - $${data.amount}`,
    html: `<h1>Payment Successful</h1><p>Transaction ID: ${data.transactionId}</p>`
  }),
  'order.shipped': (data) => ({
    subject: `Your order ${data.orderNumber} is on the way!`,
    html: `<h1>Your order is shipped!</h1><p>Tracking: ${data.trackingNumber || 'N/A'}</p>`
  })
};

async function startConsumer() {
  const retryConnect = async () => {
    try {
      const conn = await amqp.connect(process.env.RABBITMQ_URL);
      const channel = await conn.createChannel();

      const exchanges = ['user_events', 'order_events', 'payment_events'];
      for (const ex of exchanges) {
        await channel.assertExchange(ex, 'topic', { durable: true });
      }

      const q = await channel.assertQueue('notifications', { durable: true });
      await channel.bindQueue(q.queue, 'user_events', 'user.*');
      await channel.bindQueue(q.queue, 'order_events', 'order.*');
      await channel.bindQueue(q.queue, 'payment_events', 'payment.*');

      channel.consume(q.queue, async (msg) => {
        if (!msg) return;
        const routingKey = msg.fields.routingKey;
        const data = JSON.parse(msg.content.toString());
        console.log(`[NOTIFICATION] Event: ${routingKey}`, data);

        const template = emailTemplates[routingKey];
        if (template && data.email) {
          const { subject, html } = template(data);
          await sendEmail(data.email, subject, html);
        }

        channel.ack(msg);
      });
      console.log('Notification service consuming events...');
    } catch (err) {
      console.error('RabbitMQ connection failed, retrying...', err.message);
      setTimeout(retryConnect, 5000);
    }
  };
  retryConnect();
}
startConsumer();

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'notifications' }));

const PORT = process.env.PORT || 3006;
app.listen(PORT, () => console.log(`Notification Service running on port ${PORT}`));
