/**
 * controllers/tagController.js
 * ─────────────────────────────────────────────────────────────
 * CRUD operations for Tags — the M:M partner to Tasks.
 *
 * Tags are a simple, self-contained resource. The Many-to-Many
 * relationship with Tasks is managed on the Task side (Task.tags
 * is an array of ObjectId refs pointing to Tag documents).
 *
 * HTTP ↔ CRUD MAPPING:
 * ┌────────────┬─────────┬──────────────┬───────────────────────┐
 * │ Operation  │ Method  │ SQL Equiv.   │ Route                 │
 * ├────────────┼─────────┼──────────────┼───────────────────────┤
 * │ Create     │ POST    │ INSERT       │ POST /api/tags        │
 * │ Read All   │ GET     │ SELECT *     │ GET  /api/tags        │
 * │ Read One   │ GET     │ SELECT WHERE │ GET  /api/tags/:id    │
 * │ Update     │ PUT     │ UPDATE SET   │ PUT  /api/tags/:id    │
 * │ Delete     │ DELETE  │ DELETE WHERE │ DELETE /api/tags/:id  │
 * └────────────┴─────────┴──────────────┴───────────────────────┘
 * ─────────────────────────────────────────────────────────────
 */

const { validationResult } = require('express-validator');
const Tag = require('../models/Tag');
const Task = require('../models/Task');

// ── Helper: consistent response shape ────────────────────────────────────────
const respond = (res, statusCode, success, data = null, message = '') => {
  return res.status(statusCode).json({ success, data, message });
};

// ── CREATE TAG — POST /api/tags ──────────────────────────────────────────────
// NON-IDEMPOTENT: each call creates a new tag (unique constraint on name prevents true duplicates)
const createTag = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return respond(res, 400, false, null, errors.array()[0].msg);
  }

  try {
    const { name, color } = req.body;
    const tag = await Tag.create({ name, color });

    return respond(res, 201, true, tag, 'Tag created successfully');
  } catch (error) {
    if (error.code === 11000) {
      return respond(res, 409, false, null, 'A tag with this name already exists');
    }
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map((e) => e.message).join(', ');
      return respond(res, 400, false, null, msg);
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── GET ALL TAGS — GET /api/tags ─────────────────────────────────────────────
const getAllTags = async (req, res) => {
  try {
    const tags = await Tag.find().sort({ name: 1 }); // Alphabetical order

    return respond(res, 200, true, tags, `${tags.length} tag(s) found`);
  } catch (error) {
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── GET TAG BY ID — GET /api/tags/:id ────────────────────────────────────────
// Also returns the count of tasks using this tag (M:M insight)
const getTagById = async (req, res) => {
  try {
    const tag = await Tag.findById(req.params.id);

    if (!tag) {
      return respond(res, 404, false, null, 'Tag not found');
    }

    // Show how many tasks use this tag (M:M reverse lookup)
    const taskCount = await Task.countDocuments({ tags: req.params.id });

    return respond(res, 200, true, { tag, taskCount }, 'Tag retrieved successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid tag ID format');
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── UPDATE TAG — PUT /api/tags/:id ───────────────────────────────────────────
// IDEMPOTENT: same input produces the same result
const updateTag = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return respond(res, 400, false, null, errors.array()[0].msg);
  }

  try {
    const { name, color } = req.body;

    const tag = await Tag.findByIdAndUpdate(
      req.params.id,
      { name, color },
      { new: true, runValidators: true }
    );

    if (!tag) {
      return respond(res, 404, false, null, 'Tag not found');
    }

    return respond(res, 200, true, tag, 'Tag updated successfully');
  } catch (error) {
    if (error.code === 11000) {
      return respond(res, 409, false, null, 'A tag with this name already exists');
    }
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid tag ID format');
    }
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map((e) => e.message).join(', ');
      return respond(res, 400, false, null, msg);
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── DELETE TAG — DELETE /api/tags/:id ─────────────────────────────────────────
// Also removes the tag reference from all tasks that use it (M:M cleanup)
const deleteTag = async (req, res) => {
  try {
    const tag = await Tag.findByIdAndDelete(req.params.id);

    if (!tag) {
      return respond(res, 404, false, null, 'Tag not found');
    }

    // Remove this tag's ObjectId from all Task.tags arrays
    // MongoDB $pull operator removes matching values from an array
    // SQL equivalent: DELETE FROM task_tags WHERE tag_id = $1
    await Task.updateMany(
      { tags: req.params.id },
      { $pull: { tags: req.params.id } }
    );

    return respond(res, 200, true, null, 'Tag deleted and removed from all tasks');
  } catch (error) {
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid tag ID format');
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

module.exports = { createTag, getAllTags, getTagById, updateTag, deleteTag };
