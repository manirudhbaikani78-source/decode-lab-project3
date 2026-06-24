/**
 * models/Tag.js
 * ─────────────────────────────────────────────────────────────
 * A label/category that can be applied to many Tasks.
 * Used to demonstrate Many-to-Many (M:M) relationships.
 *
 * RELATIONSHIP TYPE: Many-to-Many (M:M) with Task
 *  • A Task can have multiple Tags.
 *  • A Tag can belong to multiple Tasks.
 *  • The reference array lives on the Task model (see Task.js).
 *
 * SQL EQUIVALENT (for reference):
 *   CREATE TABLE tags (
 *     id    SERIAL PRIMARY KEY,
 *     name  VARCHAR(50) NOT NULL UNIQUE,
 *     color VARCHAR(7)              -- e.g. '#FF5733'
 *   );
 *   -- Junction table for M:M
 *   CREATE TABLE task_tags (
 *     task_id INT REFERENCES tasks(id) ON DELETE CASCADE,
 *     tag_id  INT REFERENCES tags(id)  ON DELETE CASCADE,
 *     PRIMARY KEY (task_id, tag_id)
 *   );
 *
 * In MongoDB we skip the junction collection and store an array of
 * ObjectId refs on the Task document instead — simpler and idiomatic.
 * ─────────────────────────────────────────────────────────────
 */

const mongoose = require('mongoose');

const tagSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tag name is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [50, 'Tag name cannot exceed 50 characters'],
    },

    // Optional color for UI display (hex code)
    color: {
      type: String,
      default: '#6c757d',
      match: [/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, 'Color must be a valid hex code (e.g. #FF5733)'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Tag', tagSchema);
