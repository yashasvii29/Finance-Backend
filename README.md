# Finance Dashboard Backend

A production-quality REST API backend for a finance dashboard system with role-based access control, JWT authentication, analytics, and full CRUD operations.

---

## Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Runtime | Node.js | Fast, non-blocking I/O ideal for API servers |
| Framework | Express.js | Minimal, flexible, battle-tested |
| Database | MongoDB + Mongoose | Flexible schema, great for financial aggregations |
| Auth | JWT (Access + Refresh tokens) | Stateless, scalable auth with token rotation |
| Validation | express-validator | Declarative, composable input validation |
| Security | helmet, mongo-sanitize, rate-limit | Defense-in-depth approach |
| Testing | Jest + Supertest + MongoMemoryServer | Fast isolated tests without a live DB |

---

## Project Structure

```
src/
├── app.js                  # Express app + middleware setup
├── seed.js                 # DB seeder for demo data
├── config/
│   └── database.js         # MongoDB connection
├── models/
│   ├── User.js             # User schema + role enum
│   └── FinancialRecord.js  # Financial record schema
├── controllers/
│   ├── authController.js       # Register, login, refresh, logout
│   ├── userController.js       # User CRUD (admin only)
│   ├── recordController.js     # Financial record CRUD
│   └── dashboardController.js  # Analytics aggregations
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── recordRoutes.js
│   └── dashboardRoutes.js
├── middleware/
│   ├── auth.js             # authenticate + authorize middleware
│   ├── validators.js       # Input validation chains
│   └── errorHandler.js     # Global error + 404 handler
├── utils/
│   ├── jwt.js              # Token generation + verification
│   └── response.js         # Standardized API response helpers
└── tests/
    ├── setup.js            # In-memory MongoDB test setup
    ├── auth.test.js
    ├── records.test.js
    └── dashboard.test.js
```

---

## Setup & Installation

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)

### Steps

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd finance-backend

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secrets

# 4. Seed demo data (optional but recommended)
node src/seed.js

# 5. Start backend server
npm start

# 6. Run tests
npm test
```

---

## Demo Credentials (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@finance.com | Admin@123 |
| Analyst | analyst@finance.com | Analyst@123 |
| Viewer | viewer@finance.com | Viewer@123 |

---

## API Reference

Base URL: `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <accessToken>`

---

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Register new user |
| POST | `/auth/login` | No | Login and get tokens |
| POST | `/auth/refresh-token` | No | Rotate access + refresh tokens |
| POST | `/auth/logout` | Yes | Invalidate refresh token |
| GET | `/auth/me` | Yes | Get current user profile |

#### Register
```json
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123",
  "role": "viewer"
}
```

#### Login
```json
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "secret123"
}
```

---

### Users (Admin only)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/users` | List all users (paginated, searchable) |
| GET | `/users/:id` | Get user by ID |
| PATCH | `/users/:id` | Update user role/status |
| DELETE | `/users/:id` | Delete user |

#### Query params for GET /users
- `page`, `limit` — pagination
- `search` — search by name or email
- `role` — filter by role (viewer/analyst/admin)
- `isActive` — filter by status (true/false)

---

### Financial Records

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| GET | `/records` | All | List records (paginated, filterable) |
| GET | `/records/:id` | All | Get single record |
| POST | `/records` | Admin | Create record |
| PATCH | `/records/:id` | Admin | Update record |
| DELETE | `/records/:id` | Admin | Soft delete record |

#### Record Body
```json
{
  "title": "Monthly Salary",
  "amount": 75000,
  "type": "income",
  "category": "salary",
  "date": "2024-08-01",
  "notes": "Regular monthly pay"
}
```

#### Types: `income` | `expense`

#### Categories: `salary`, `freelance`, `investment`, `rental`, `food`, `transport`, `utilities`, `healthcare`, `entertainment`, `education`, `shopping`, `other`

#### Query params for GET /records
- `page`, `limit` — pagination
- `type` — income or expense
- `category` — filter by category
- `startDate`, `endDate` — date range (ISO format)
- `minAmount`, `maxAmount` — amount range
- `search` — full-text search on title and notes
- `sortBy` — field to sort by (default: date)
- `order` — asc or desc (default: desc)

---

### Dashboard Analytics

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| GET | `/dashboard/summary` | All | Total income, expenses, net balance |
| GET | `/dashboard/categories` | All | Category-wise breakdown |
| GET | `/dashboard/trends/monthly` | All | Monthly income/expense trends |
| GET | `/dashboard/trends/weekly` | All | Weekly trends |
| GET | `/dashboard/recent` | All | Recent transactions |

#### Query params for /dashboard/summary
- `period` — week, month, quarter, year (default: month)
- `startDate`, `endDate` — custom date range

---

## Role Permission Matrix

| Action | Viewer | Analyst | Admin |
|---|---|---|---|
| View records | Yes | Yes | Yes |
| View dashboard | Yes | Yes | Yes |
| Create records | No | No | Yes |
| Update records | No | No | Yes |
| Delete records | No | No | Yes |
| Manage users | No | No | Yes |

---

## Security Features

- **JWT Access + Refresh Tokens** — Short-lived access tokens (15m), rotating refresh tokens (7d)
- **Refresh Token Rotation** — Old token invalidated on every refresh
- **Rate Limiting** — 100 req/15min globally, 10 req/15min on auth endpoints
- **Helmet** — Secure HTTP headers
- **Mongo Sanitize** — Prevents NoSQL injection
- **Input Validation** — express-validator on all endpoints
- **Soft Delete** — Records are never hard deleted from DB

---

## Design Assumptions

1. Only admins can create financial records (analysts/viewers are read-only consumers of the dashboard)
2. Soft delete is used for records — deleted records are hidden from APIs but preserved in DB
3. Refresh token rotation is implemented for security — each refresh invalidates the previous token
4. Analysts and Viewers have identical read permissions; the distinction is for future expansion
5. All monetary amounts are stored in base currency units (no multi-currency support)
6. The `date` field on records represents the actual transaction date, not the creation date

---

## Running Tests

```bash
npm test                  # Run all tests
npm run test:coverage     # Run with coverage report
```

Tests use `mongodb-memory-server` — no external DB required.

---

## Sample API Response Format

### Success
```json
{
  "success": true,
  "message": "Records fetched",
  "data": { ... },
  "pagination": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### Error
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "amount", "message": "Amount must be a positive number" }
  ]
}
```
