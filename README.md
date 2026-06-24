# Project 3: Database Integration

> **DecodeLabs Full Stack Development Internship**
> Connect a backend to a database — the persistence layer that bridges application logic and permanent storage.

---

## 📋 Project Overview

This project implements a complete **Node.js + Express + MongoDB** backend with full CRUD operations, demonstrating clean database integration patterns that mirror both NoSQL and relational approaches. It's the "persistence phase" — everything persists in MongoDB, not in-memory variables.

### What This Project Covers

| Pillar | What's Demonstrated |
|--------|-------------------|
| **Schema Design** | 3 relationship types (1:1, 1:M, M:M) with proper FK-style references |
| **DB Connection** | Mongoose ODM with environment-based config and error handling |
| **CRUD Operations** | Full RESTful API mapped to HTTP verbs with proper status codes |
| **Data Integrity** | Schema-level validation + middleware-level sanitization (defense in depth) |
| **Security** | Injection prevention explained, input validation enforced |

---

## 🏗️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| **Node.js** | JavaScript runtime for the backend |
| **Express.js** | HTTP framework for routing and middleware |
| **MongoDB** | NoSQL document database |
| **Mongoose** | ODM (Object Document Mapper) — provides schemas, validation, and type safety |
| **express-validator** | Middleware-level input sanitization and validation |
| **dotenv** | Loads environment variables from `.env` |
| **nodemon** | Auto-restarts server on file changes (dev only) |

---

## 📁 Project Structure

```
project3-database-integration/
│
├── config/
│   └── db.js                 # MongoDB connection (Mongoose)
│
├── models/                   # Mongoose schemas (the "M" in MVC)
│   ├── User.js               # User account schema
│   ├── UserProfile.js        # 1:1 profile schema
│   ├── Task.js               # Main resource schema
│   └── Tag.js                # M:M tag schema
│
├── controllers/              # Business logic (the "C" in MVC)
│   ├── userController.js     # User + Profile CRUD
│   ├── taskController.js     # Task CRUD
│   └── tagController.js      # Tag CRUD
│
├── routes/                   # Route definitions
│   ├── userRoutes.js         # /api/users endpoints
│   ├── taskRoutes.js         # /api/tasks endpoints
│   └── tagRoutes.js          # /api/tags endpoints
│
├── middleware/
│   ├── errorHandler.js       # 404 + global error handler
│   └── validators.js         # express-validator chains
│
├── seed.js                   # Sample data seeder
├── server.js                 # Application entry point
├── .env.example              # Environment variable template
├── .gitignore
├── SCHEMA.md                 # Schema design documentation
├── package.json
└── README.md                 # ← You are here
```

---

## 🚀 Setup Instructions

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ installed
- [MongoDB](https://www.mongodb.com/) running locally **or** a [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster

### 1. Clone & Install

```bash
# Navigate to the project directory
cd project3-database-integration

# Install dependencies
npm install
```

### 2. Configure Environment

```bash
# Copy the example env file
cp .env.example .env

# Edit .env with your MongoDB URI
# Local:  mongodb://localhost:27017/decodelabs_db
# Atlas:  mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/decodelabs_db
```

### 3. Seed the Database (Optional)

```bash
npm run seed
```

This populates the database with sample users, profiles, tasks, and tags so you can immediately test the API.

### 4. Start the Server

```bash
# Development (auto-restart on changes)
npm run dev

# Production
npm start
```

The server starts on `http://localhost:5000` (or your configured PORT).

---

## 📡 API Endpoint Reference

### Health Check

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/` | Server status + available endpoints |

### Tasks (Main Resource)

| Method | Route | Operation | SQL Equivalent |
|--------|-------|-----------|---------------|
| `POST` | `/api/tasks` | Create a task | `INSERT INTO tasks (...)` |
| `GET` | `/api/tasks` | Get all tasks | `SELECT * FROM tasks` |
| `GET` | `/api/tasks/:id` | Get one task | `SELECT * FROM tasks WHERE id = $1` |
| `PUT` | `/api/tasks/:id` | Update a task | `UPDATE tasks SET ... WHERE id = $1` |
| `DELETE` | `/api/tasks/:id` | Delete a task | `DELETE FROM tasks WHERE id = $1` |

**Query Filters:** `GET /api/tasks?status=pending&priority=high&userId=<id>`

### Users

| Method | Route | Operation |
|--------|-------|-----------|
| `POST` | `/api/users` | Create a user |
| `GET` | `/api/users` | Get all users |
| `GET` | `/api/users/:id` | Get user + profile + task count |
| `PUT` | `/api/users/:id` | Update a user |
| `DELETE` | `/api/users/:id` | Delete user (cascades to profile & tasks) |

### User Profiles (1:1)

| Method | Route | Operation |
|--------|-------|-----------|
| `POST` | `/api/users/:id/profile` | Create profile for user |
| `GET` | `/api/users/:id/profile` | Get user's profile |
| `PUT` | `/api/users/:id/profile` | Update user's profile |

### Tags (M:M with Tasks)

| Method | Route | Operation |
|--------|-------|-----------|
| `POST` | `/api/tags` | Create a tag |
| `GET` | `/api/tags` | Get all tags |
| `GET` | `/api/tags/:id` | Get tag + task count |
| `PUT` | `/api/tags/:id` | Update a tag |
| `DELETE` | `/api/tags/:id` | Delete tag (removes from all tasks) |

### Response Shape

Every endpoint returns a consistent JSON structure:

```json
{
  "success": true,
  "data": { ... },
  "message": "Task created successfully"
}
```

### HTTP Status Codes Used

| Code | Meaning | When |
|------|---------|------|
| `200` | OK | Successful GET, PUT, DELETE |
| `201` | Created | Successful POST (new resource created) |
| `400` | Bad Request | Validation error, invalid ID format |
| `404` | Not Found | Resource doesn't exist, invalid route |
| `409` | Conflict | Duplicate value (unique constraint violated) |
| `500` | Server Error | Unhandled internal error |

---

## 🔐 Security: Injection Prevention

### How SQL Injection Works

In a vulnerable system using raw string concatenation:

```sql
-- Intended query:
SELECT * FROM users WHERE username = 'john';

-- Malicious input: ' OR 1=1 --
-- The query becomes:
SELECT * FROM users WHERE username = '' OR 1=1 --';
-- This returns ALL rows — the attacker bypasses authentication.
```

The attacker "breaks out" of the quoted string, injects their own SQL logic (`OR 1=1` is always true), and comments out the rest of the query (`--`).

### Why Parameterized Queries / ORMs Prevent This

```sql
-- Parameterized query (safe):
SELECT * FROM users WHERE username = $1;
-- $1 is bound to 'whatever the user typed' — it's NEVER concatenated into the SQL string.
-- Even if the input is ' OR 1=1 --, the database treats it as a literal string value.
```

**Mongoose (our ODM) uses parameterized queries by design.** When you write:

```javascript
const user = await User.findOne({ username: req.body.username });
```

Mongoose passes `req.body.username` as a **bound parameter** to MongoDB — the value is never interpolated into the query string. This makes injection structurally impossible through Mongoose's query API.

### Our Defense-in-Depth Strategy

| Layer | What It Does | How |
|-------|-------------|-----|
| **1. Express-validator** | Rejects bad input before it reaches the controller | Validates types, lengths, formats at middleware level |
| **2. Mongoose Schema** | Enforces constraints at the model level | `required`, `enum`, `min/max`, `match` validators |
| **3. Mongoose Query Engine** | Parameterizes all DB queries automatically | No raw string concatenation ever touches MongoDB |

The **database is the final source of truth** — we never trust application logic blindly.

---

## ⚠️ Database Connection Error Scenarios

The `config/db.js` file handles these failure modes:

| Scenario | What Happens | How We Handle It |
|----------|-------------|-----------------|
| `MONGODB_URI` not set in `.env` | Can't connect at all | Logs error message, calls `process.exit(1)` |
| Wrong credentials / bad URI | Mongoose throws on `connect()` | Caught in try/catch, logged, exits |
| Database server unreachable | Connection times out | Caught in try/catch, logged, exits |
| Mid-runtime disconnect | Network blip after startup | `disconnected` event logs warning; Mongoose auto-reconnects |
| Successful reconnection | Network restored | `reconnected` event logs confirmation |

**Design choice:** We crash early (`process.exit(1)`) on startup failures. A server running without a database is worse than no server at all — it would accept requests and silently fail on every DB operation.

---

## 💡 Idempotency Notes

These are documented in the code comments and matter for API design:

| Method | Idempotent? | Explanation |
|--------|-------------|-------------|
| `GET` | ✅ Yes | Reading data never changes it |
| `POST` | ❌ No | Calling `POST /api/tasks` twice creates **two** tasks with different `_id` values |
| `PUT` | ✅ Yes | Calling `PUT /api/tasks/:id` with the same body multiple times always produces the same result |
| `DELETE` | ✅ Yes | The first call deletes the resource; subsequent calls return 404 (same outcome: resource is gone) |

---

## 🔄 Alternative Approach: SQL (PostgreSQL/MySQL)

> **This project uses MongoDB, but here's how the same data model would look in a relational database.**

If you were using **PostgreSQL** or **MySQL** instead of MongoDB:

### Key Differences

| Concern | MongoDB (This Project) | PostgreSQL/MySQL |
|---------|----------------------|-----------------|
| **Schema** | Flexible (Mongoose enforces structure) | Rigid (DDL-defined tables) |
| **Primary Key** | `_id` (auto-generated ObjectId) | `id SERIAL PRIMARY KEY` |
| **Foreign Keys** | ObjectId refs (app-level enforcement) | `REFERENCES` constraint (DB-enforced) |
| **1:1 Relationship** | `unique: true` on FK field | `FOREIGN KEY ... UNIQUE` |
| **1:M Relationship** | ObjectId ref on the "many" side | `FOREIGN KEY` on child table |
| **M:M Relationship** | Array of ObjectId refs | Junction/bridge table (`task_tags`) |
| **Joins** | `populate()` (app-level) | `JOIN` (DB-level, optimized by query planner) |
| **Validation** | Mongoose validators | `CHECK`, `NOT NULL`, `UNIQUE` constraints |
| **ORM/ODM** | Mongoose (ODM) | Sequelize, Prisma, or Knex.js (ORM) |
| **Cascade Deletes** | Manual in controller code | `ON DELETE CASCADE` in FK definition |
| **Transactions** | Supported (replica set required) | Built-in, mature ACID transactions |

### SQL Schema Equivalent

```sql
-- Users table
CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  username   VARCHAR(30)  NOT NULL UNIQUE,
  email      VARCHAR(255) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  role       VARCHAR(10)  DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- User Profiles table (1:1 with users)
CREATE TABLE user_profiles (
  id         SERIAL PRIMARY KEY,
  user_id    INT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  bio        TEXT,
  avatar_url VARCHAR(500),
  age        INT CHECK (age >= 18),
  location   VARCHAR(100)
);

-- Tags table
CREATE TABLE tags (
  id    SERIAL PRIMARY KEY,
  name  VARCHAR(50) NOT NULL UNIQUE,
  color VARCHAR(7)
);

-- Tasks table (1:M with users)
CREATE TABLE tasks (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(100) NOT NULL,
  description TEXT,
  status      VARCHAR(20)  DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed')),
  priority    VARCHAR(10)  DEFAULT 'medium'  CHECK (priority IN ('low','medium','high')),
  due_date    DATE,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW()
);

-- Junction table for M:M (tasks ↔ tags)
CREATE TABLE task_tags (
  task_id INT REFERENCES tasks(id) ON DELETE CASCADE,
  tag_id  INT REFERENCES tags(id)  ON DELETE CASCADE,
  PRIMARY KEY (task_id, tag_id)
);
```

**When to choose SQL over MongoDB:**
- You need strong referential integrity enforced at the database engine level
- Your data is highly relational with many JOINs
- You need complex transactions (e.g., banking, e-commerce checkout)
- Your schema is well-defined and unlikely to change frequently

**When MongoDB shines:**
- Flexible schemas that evolve quickly during development
- Document-oriented data (e.g., user-generated content, logs)
- Horizontal scaling (sharding) is needed
- Nested/embedded data structures are natural for your domain

---

## 🧪 Testing with Postman / cURL

### Create a User

```bash
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "email": "test@example.com", "password": "mypass123"}'
```

### Create a Task

```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "My first task", "description": "Testing the API", "user": "<USER_ID_HERE>"}'
```

### Get All Tasks (with filters)

```bash
curl http://localhost:5000/api/tasks?status=pending&priority=high
```

---

## 📜 License

Built as part of the DecodeLabs Full Stack Development Industrial Training Program.
