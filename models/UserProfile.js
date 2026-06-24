/**
 * models/UserProfile.js
 * ─────────────────────────────────────────────────────────────
 * Extended profile data for a User — demonstrates a 1:1 relationship.
 *
 * RELATIONSHIP TYPE: One-to-One (1:1)
 *  • Each User has at most one UserProfile.
 *  • The `user` field is a Foreign Key reference (ObjectId) to the User collection.
 *  • `unique: true` on the `user` field enforces the 1:1 constraint — a second
 *    profile for the same user will throw a duplicate key error.
 *
 * SQL EQUIVALENT (for reference):
 *   CREATE TABLE user_profiles (
 *     id         SERIAL PRIMARY KEY,
 *     user_id    INT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 *     bio        TEXT,
 *     avatar_url VARCHAR(500),
 *     age        INT CHECK (age >= 18),
 *     location   VARCHAR(100)
 *   );
 *
 * WHY SEPARATE COLLECTION vs EMBEDDING?
 *  Embedding the profile inside the User document is also valid in MongoDB.
 *  A separate collection is chosen here to explicitly show Foreign Key–style
 *  referencing with ObjectId refs — the same pattern you'd use in SQL.
 * ─────────────────────────────────────────────────────────────
 */

const mongoose = require('mongoose');

const userProfileSchema = new mongoose.Schema(
  {
    // ── Foreign Key reference to User ──────────────────────────
    // ObjectId ref is MongoDB's equivalent of a FK in relational DBs.
    // `unique: true` enforces the 1:1 constraint at the DB level.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',                           // Tells Mongoose which collection to populate from
      required: [true, 'User reference is required'],
      unique: true,                          // Enforces 1:1 — one profile per user
    },

    bio: {
      type: String,
      maxlength: [300, 'Bio cannot exceed 300 characters'],
      default: '',
    },

    avatarUrl: {
      type: String,
      default: '',
    },

    // Custom validator — SQL CHECK (age >= 18) equivalent
    age: {
      type: Number,
      min: [18, 'Age must be at least 18'],
      max: [120, 'Age must be a realistic value'],
    },

    location: {
      type: String,
      maxlength: [100, 'Location cannot exceed 100 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('UserProfile', userProfileSchema);
