# 🛍️ NexusShop — Full-Stack Microservices E-Commerce

A production-grade e-commerce platform built with microservices architecture, React, Node.js, and Docker.

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Browser                           │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP
┌────────────────────────▼────────────────────────────────────┐
│                    Nginx (Port 80)                          │
│           Reverse Proxy + Static File Server                │
└──────────────┬─────────────────────┬───────────────────────┘
               │ /api/*              │ /*
┌──────────────▼──────────┐  ┌──────▼──────────────────────┐
│      API Gateway         │  │     Frontend (React/Vite)   │
│      Port 3000           │  │     Port 80                 │
│  Rate limiting, JWT auth │  │  Redux, React Router        │
└──┬───┬───┬───┬───┬───┘  └─────────────────────────────┘
   │   │   │   │   │
   ▼   ▼   ▼   ▼   ▼  (Internal Docker Network)
┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐┌────┐
│Auth││Prod││Cart││Ord ││Pay ││Notif│
│3001││3002││3003││3004││3005││3006 │
└──┬─┘└──┬─┘└──┬─┘└──┬─┘└──┬─┘└──┬──┘
   │     │     │     │     │     │
   ▼     ▼     ▼     ▼     ▼     ▼
┌──────┐ ┌──────┐ ┌──────┐ ┌──────────┐
│Postgres│ │Mongo │ │Redis │ │RabbitMQ  │
│Users  │ │Prod. │ │Cache │ │Events    │
│Orders │ │Cart  │ │Sess. │ │Notifs    │
└──────┘ └──────┘ └──────┘ └──────────┘
```

## 🚀 Quick Start

### Prerequisites
- Docker 24+
- Docker Compose v2+

### One-Command Deploy

```bash
git clone <repo>
cd ecommerce
docker-compose up -d
```

Open **http://localhost** in your browser.

### Seed Demo Data

```bash
# After containers are up:
docker exec ecommerce-products sh -c "npm install pg bcryptjs mongoose && node /app/seed.js" 2>/dev/null || \
  docker exec ecommerce-products node /app/seed.js
```

Or run directly:
```bash
cd scripts
npm install
node seed.js
```

### Demo Credentials

| Role     | Email                     | Password       |
|----------|---------------------------|----------------|
| Admin    | admin@nexusshop.com       | Admin1234!     |
| Customer | jane@nexusshop.com        | Customer123!   |

---

## 🏗️ Architecture

### Microservices

| Service | Port | Description | Database |
|---------|------|-------------|----------|
| **API Gateway** | 3000 | Routing, rate limiting, JWT auth | Redis |
| **Auth Service** | 3001 | Register, login, refresh tokens, RBAC | PostgreSQL + Redis |
| **Product Service** | 3002 | CRUD products, search, categories, reviews | MongoDB + Redis |
| **Cart Service** | 3003 | Cart management, wishlist | MongoDB |
| **Order Service** | 3004 | Order lifecycle, status tracking | PostgreSQL |
| **Payment Service** | 3005 | Mock payment processing | PostgreSQL |
| **Notification Service** | 3006 | Event-driven emails via RabbitMQ | — |

### Infrastructure

| Component | Purpose |
|-----------|---------|
| **Nginx** | Reverse proxy, static files, SSL termination |
| **PostgreSQL 15** | Users, orders, payments |
| **MongoDB 6** | Products, cart data |
| **Redis 7** | Session cache, token blacklist, rate limiting |
| **RabbitMQ 3.12** | Async event bus (user.registered, order.created, payment.success...) |

---

## 🔐 Security Features

- **JWT access tokens** (15min expiry) + **refresh tokens** (7 days)
- **Token rotation** on refresh
- **Token blacklisting** via Redis on logout
- **Role-based access control**: Admin vs Customer
- **Rate limiting** on API Gateway (30 req/min general, 10/min auth)
- **Bcrypt** password hashing (12 rounds)
- **Helmet.js** security headers

---

## 🎯 Key Features

### Frontend (React + Redux)
- Home page with featured products & category browsing
- Product listing with filters (category, price, rating, search) + pagination
- Product detail page with image gallery, specs, reviews
- Persistent shopping cart with real-time totals
- Wishlist management
- 3-step checkout flow (shipping → payment → review)
- JWT auth with automatic token refresh
- User dashboard with order history & stats
- Admin panel to create/edit/delete products
- Responsive dark theme UI

### Backend
- RESTful APIs with proper status codes and error handling
- Product full-text search with MongoDB text indexes
- Redis caching for product listings (2 min TTL)
- Event-driven architecture via RabbitMQ
- Automatic order status updates from payment events
- Pagination on all list endpoints

---

## 🛠️ Development

### Local Service Development

```bash
# Start only infrastructure
docker-compose up -d postgres mongodb redis rabbitmq

# Run a service locally
cd services/auth-service
cp .env.example .env  # edit DATABASE_URL to localhost
npm install
npm start
```

### View Logs

```bash
docker-compose logs -f api-gateway
docker-compose logs -f auth-service
docker-compose logs -f --tail=50  # all services
```

### RabbitMQ Management UI
Open http://localhost:15672 (user: `rabbituser`, pass: `rabbitpass`)

---

## 📁 Project Structure

```
ecommerce/
├── docker-compose.yml          # Orchestrates all services
├── nginx/
│   └── nginx.conf              # Reverse proxy config
├── frontend/                   # React + Vite + Redux
│   ├── src/
│   │   ├── pages/              # Route components
│   │   ├── components/         # Reusable components
│   │   ├── store/slices/       # Redux state
│   │   └── services/api.js     # Axios + auth interceptors
│   └── Dockerfile
├── services/
│   ├── api-gateway/            # Entry point, routing, auth
│   ├── auth-service/           # JWT auth, RBAC
│   ├── product-service/        # Product CRUD + search
│   ├── cart-service/           # Cart + wishlist
│   ├── order-service/          # Order lifecycle
│   ├── payment-service/        # Mock payments
│   └── notification-service/   # Event consumer
└── scripts/
    ├── postgres-init.sql        # Schema initialization
    └── seed.js                  # Demo data seeder
```

---

## 🧪 Test Payment Cards

| Card Number | Result |
|-------------|--------|
| `4242 4242 4242 4242` | ✅ Success |
| `4000 0000 0000 0002` | ❌ Declined |
| Any other valid Luhn number | 95% success rate |

---

## 📊 Event Flow

```
User registers → [user.registered] → Notification: Welcome email
Order placed  → [order.created]   → Notification: Order confirmation
Payment done  → [payment.success] → Order: Status → processing
                                  → Notification: Payment receipt
Order shipped → [order.shipped]   → Notification: Shipping update
```

---

## 🔧 Environment Variables

Each service has a `.env` file. Key variables:

```env
# API Gateway
JWT_SECRET=<change-in-production>
REDIS_URL=redis://:password@redis:6379

# Auth Service  
DATABASE_URL=postgresql://user:pass@postgres:5432/db
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Product Service
MONGODB_URL=mongodb://user:pass@mongodb:27017/db?authSource=admin

# Payment Service
PAYMENT_SUCCESS_RATE=0.95  # Simulate payment failures
```

---

Built with ❤️ using React, Node.js, Docker, PostgreSQL, MongoDB, Redis, and RabbitMQ.
