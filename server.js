/**
 * server.js — Application Entry Point
 * ─────────────────────────────────────────────────────────────
 * DecodeLabs Project 3: Database Integration
 *
 * STARTUP SEQUENCE:
 *  1. Load environment variables from .env
 *  2. Establish MongoDB connection (fail-fast if unreachable)
 *  3. Register middleware (JSON parser BEFORE routes — critical!)
 *  4. Mount API route groups
 *  5. Register error-handling middleware (AFTER routes)
 *  6. Start listening
 *
 * ⚠  IMPORTANT: express.json() MUST come before route registration.
 *    Without it, req.body will be `undefined` for every POST/PUT,
 *    and you'll spend hours debugging why your data isn't saving.
 * ─────────────────────────────────────────────────────────────
 */

// ── 1. Load environment variables ────────────────────────────────────────────
// dotenv reads the .env file and injects values into process.env
// This MUST be called before anything that uses process.env (like db.js)
require('dotenv').config();

const express = require('express');
const connectDB = require('./config/db');

// Import route modules
const taskRoutes = require('./routes/taskRoutes');
const userRoutes = require('./routes/userRoutes');
const tagRoutes  = require('./routes/tagRoutes');

// Import error handling middleware
const { notFound, errorHandler } = require('./middleware/errorHandler');

// ── 2. Connect to MongoDB ────────────────────────────────────────────────────
// This is an async call — the server won't start until the DB is connected.
// If connection fails, connectDB calls process.exit(1) so we crash early.
connectDB();

// ── 3. Create Express app & register middleware ──────────────────────────────
const app = express();

// Parse incoming JSON request bodies — THIS MUST BE BEFORE ROUTE REGISTRATION.
// Without this line, req.body is `undefined` and every POST/PUT will silently fail.
app.use(express.json());

// Parse URL-encoded form data (for tools like Postman form submissions)
app.use(express.urlencoded({ extended: true }));

// ── 4. Mount API routes ──────────────────────────────────────────────────────
// Each route group handles a specific resource, following RESTful conventions.
// All routes are prefixed with /api for clean namespacing.
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tags',  tagRoutes);

// ── Root health-check route ──────────────────────────────────────────────────
// Quick sanity check to verify the server is alive
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'DecodeLabs Project 3 — Database Integration API is running!',
    endpoints: {
      tasks: '/api/tasks',
      users: '/api/users',
      tags:  '/api/tags',
    },
  });
});

// ── 5. Error-handling middleware (MUST be registered AFTER routes) ────────────
// Express error handlers have 4 parameters: (err, req, res, next)
// They only fire when next(err) is called or an unhandled error propagates.
app.use(notFound);
app.use(errorHandler);

// ── 6. Start the server ──────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════════════════╗
  ║   DecodeLabs Project 3 — Database Integration           ║
  ║   Server running on port ${PORT}                           ║
  ║   Environment: ${process.env.NODE_ENV || 'development'}                        ║
  ╚══════════════════════════════════════════════════════════╝
  `);
});
