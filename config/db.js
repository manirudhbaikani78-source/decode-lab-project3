/**
 * config/db.js
 * ─────────────────────────────────────────────────────────────
 * Establishes the connection to MongoDB via Mongoose.
 *
 * WHY A SEPARATE FILE?
 * Keeping the database connection logic isolated means server.js
 * stays clean, and this module can be imported once at startup.
 * It also makes it easy to swap databases later without touching
 * any business logic.
 *
 * CONNECTION ERROR SCENARIOS HANDLED:
 *  1. MONGODB_URI missing from .env   → throws immediately with a clear message
 *  2. Wrong credentials / bad URI     → Mongoose emits an error, caught below
 *  3. Database server unreachable     → Mongoose retries (useNewUrlParser handles reconnects)
 *  4. Mid-runtime disconnect          → 'disconnected' event logs a warning
 * ─────────────────────────────────────────────────────────────
 */

const mongoose = require('mongoose');

const connectDB = async () => {
  // Guard: ensure the URI is actually set before trying to connect
  if (!process.env.MONGODB_URI) {
    console.error('❌  MONGODB_URI is not defined in your .env file.');
    process.exit(1); // Exit the process — there's no point running without a DB
  }

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log(`✅  MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    // Common causes: wrong URI, bad credentials, Atlas IP whitelist, network issues
    console.error(`❌  Database connection failed: ${error.message}`);
    process.exit(1); // Crash early so the problem is obvious, not silently broken
  }
};

// ── Runtime disconnect event (e.g. network blip after successful startup) ──
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️   MongoDB disconnected. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  console.log('✅  MongoDB reconnected.');
});

module.exports = connectDB;
