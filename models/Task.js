/**
 * models/Task.js
 * ─────────────────────────────────────────────────────────────
 * The primary resource for this API — a Task owned by a User.
 *
 * RELATIONSHIPS:
 *  • M:1  with User  (many tasks belong to one user)    — 1:Many from User's side
 *  • M:M  with Tag   (a task can have multiple tags)    — Many-to-Many
 *
 * SQL EQUIVALENT (for reference):
 *   CREATE TABLE tasks (
 *     id          SERIAL PRIMARY KEY,
 *     title       VARCHAR(100) NOT NULL,
 *     description TEXT,
 *     status      VARCHAR(20)  DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed')),
 *     priority    VARCHAR(10)  DEFAULT 'medium'  CHECK (priority IN ('low','medium','high')),
 *     due_date    DATE,
 *     user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 *     created_at  TIMESTAMP DEFAULT NOW(),
 *     updated_at  TIMESTAMP DEFAULT NOW()
 *   );
 *   -- Tags handled by junction table task_tags (see Tag.js)
 * ─────────────────────────────────────────────────────────────
 */

const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },

    // enum acts like a SQL CHECK constraint — only these values are accepted
    status: {
      type: String,
      enum: {
        values: ['pending', 'in_progress', 'completed'],
        message: 'Status must be pending, in_progress, or completed',
      },
      default: 'pending',
    },

    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high'],
        message: 'Priority must be low, medium, or high',
      },
      default: 'medium',
    },

    dueDate: {
      type: Date,
      default: null,
    },

    // ── Foreign Key: Many Tasks → One User (1:Many from User's side) ──
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'user ID is required'],
    },

    // ── Foreign Key Array: Many Tasks ↔ Many Tags (M:M) ──────────────
    // MongoDB's way of handling M:M — store an array of ObjectId refs.
    // No junction collection needed; populate() resolves them at query time.
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tag',
      },
    ],
  },
  {
    timestamps: true, // createdAt, updatedAt added automatically
  }
);

// ── Index for faster queries by user ─────────────────────────────────────────
// Equivalent to: CREATE INDEX idx_tasks_user_id ON tasks(user_id);
taskSchema.index({ user: 1 });
taskSchema.index({ status: 1 });

module.exports = mongoose.model('Task', taskSchema);
