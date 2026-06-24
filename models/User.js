/**
 * models/User.js
 * ─────────────────────────────────────────────────────────────
 * Represents an application user.
 *
 * RELATIONSHIPS:
 *  • 1:1  with UserProfile  (one user has exactly one profile)
 *  • 1:M  with Task         (one user can own many tasks)
 *
 * SQL EQUIVALENT (for reference):
 *   CREATE TABLE users (
 *     id       SERIAL PRIMARY KEY,
 *     username VARCHAR(30)  NOT NULL UNIQUE,
 *     email    VARCHAR(255) NOT NULL UNIQUE,
 *     password VARCHAR(255) NOT NULL,
 *     role     VARCHAR(10)  DEFAULT 'user',
 *     created_at TIMESTAMP  DEFAULT NOW()
 *   );
 *
 * INTEGRITY CONSTRAINTS:
 *  - required   → SQL NOT NULL
 *  - unique     → SQL UNIQUE INDEX
 *  - minlength  → SQL CHECK (length(username) >= 3)
 *  - enum       → SQL CHECK (role IN ('user','admin'))
 *  - match      → SQL CHECK (email LIKE '%@%')
 * ─────────────────────────────────────────────────────────────
 */

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],       // NOT NULL equivalent
      unique: true,                                    // UNIQUE INDEX equivalent
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      // Simple regex validator — CHECK constraint equivalent
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },

    // In a real app, ALWAYS hash passwords (e.g. bcrypt) before saving.
    // This project focuses on DB integration, so hashing is noted but not implemented.
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      // Never return the password field in API responses — handled in controllers
      select: false,
    },

    role: {
      type: String,
      enum: {
        values: ['user', 'admin'],
        message: 'Role must be either "user" or "admin"',
      },
      default: 'user',
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  }
);

module.exports = mongoose.model('User', userSchema);
