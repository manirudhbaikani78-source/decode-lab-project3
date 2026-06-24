/**
 * controllers/taskController.js
 * ─────────────────────────────────────────────────────────────
 * Contains the business logic for every Task-related HTTP request.
 * Routes call these functions; controllers talk to the Model.
 *
 * HTTP ↔ CRUD ↔ SQL MAPPING (as required by the project spec):
 * ┌────────────┬─────────────┬──────────────┬──────────────────────┐
 * │ Operation  │ HTTP Method │ SQL Equiv.   │ Route                │
 * ├────────────┼─────────────┼──────────────┼──────────────────────┤
 * │ Create     │ POST        │ INSERT       │ POST /api/tasks      │
 * │ Read All   │ GET         │ SELECT *     │ GET  /api/tasks      │
 * │ Read One   │ GET         │ SELECT WHERE │ GET  /api/tasks/:id  │
 * │ Update     │ PUT         │ UPDATE SET   │ PUT  /api/tasks/:id  │
 * │ Delete     │ DELETE      │ DELETE WHERE │ DELETE /api/tasks/:id│
 * └────────────┴─────────────┴──────────────┴──────────────────────┘
 *
 * IDEMPOTENCY NOTE:
 *  - POST is NON-IDEMPOTENT: calling POST /api/tasks twice with the same
 *    body creates TWO separate task documents with different _id values.
 *  - PUT is IDEMPOTENT: calling PUT /api/tasks/:id multiple times with
 *    the same body always results in the same final state.
 * ─────────────────────────────────────────────────────────────
 */

const { validationResult } = require('express-validator');
const Task = require('../models/Task');

// ── Helper: consistent response shape ────────────────────────────────────────
const respond = (res, statusCode, success, data = null, message = '') => {
  return res.status(statusCode).json({ success, data, message });
};

// ────────────────────────────────────────────────────────────────────────────
// CREATE  — POST /api/tasks
// SQL equivalent: INSERT INTO tasks (...) VALUES (...)
//
// NON-IDEMPOTENT: each call creates a new document with a new _id.
// ────────────────────────────────────────────────────────────────────────────
const createTask = async (req, res) => {
  // express-validator errors are checked here (see taskValidation middleware)
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return respond(res, 400, false, null, errors.array()[0].msg);
  }

  try {
    const { title, description, status, priority, dueDate, user, tags } = req.body;

    const task = await Task.create({ title, description, status, priority, dueDate, user, tags });

    // Populate user and tags so the response includes full objects, not just IDs
    await task.populate('user', 'username email');
    await task.populate('tags', 'name color');

    return respond(res, 201, true, task, 'Task created successfully');
  } catch (error) {
    // Mongoose duplicate key or validation error
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map((e) => e.message).join(', ');
      return respond(res, 400, false, null, msg);
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ────────────────────────────────────────────────────────────────────────────
// READ ALL  — GET /api/tasks
// SQL equivalent: SELECT * FROM tasks [WHERE ...] [ORDER BY ...]
// Supports optional query params: ?status=pending&priority=high&userId=<id>
// ────────────────────────────────────────────────────────────────────────────
const getAllTasks = async (req, res) => {
  try {
    const filter = {};

    // Optional filters from query string — never concatenate raw strings into queries.
    // Mongoose parameterizes these values automatically, preventing injection.
    if (req.query.status)   filter.status   = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.userId)   filter.user     = req.query.userId;

    const tasks = await Task.find(filter)
      .populate('user', 'username email')  // JOIN-like: replaces ObjectId with user data
      .populate('tags', 'name color')
      .sort({ createdAt: -1 });            // Newest first

    return respond(res, 200, true, tasks, `${tasks.length} task(s) found`);
  } catch (error) {
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ────────────────────────────────────────────────────────────────────────────
// READ ONE  — GET /api/tasks/:id
// SQL equivalent: SELECT * FROM tasks WHERE id = $1
// ────────────────────────────────────────────────────────────────────────────
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('user', 'username email')
      .populate('tags', 'name color');

    if (!task) {
      // 404 is the correct code when the resource doesn't exist
      return respond(res, 404, false, null, 'Task not found');
    }

    return respond(res, 200, true, task, 'Task retrieved successfully');
  } catch (error) {
    // Mongoose throws a CastError if the :id is not a valid ObjectId format
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid task ID format');
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ────────────────────────────────────────────────────────────────────────────
// UPDATE  — PUT /api/tasks/:id
// SQL equivalent: UPDATE tasks SET ... WHERE id = $1
//
// IDEMPOTENT: applying the same update multiple times produces the same result.
// ────────────────────────────────────────────────────────────────────────────
const updateTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return respond(res, 400, false, null, errors.array()[0].msg);
  }

  try {
    const { title, description, status, priority, dueDate, tags } = req.body;

    // { new: true }        → return the updated document (not the old one)
    // { runValidators: true } → run schema validators on the update (important!)
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { title, description, status, priority, dueDate, tags },
      { new: true, runValidators: true }
    )
      .populate('user', 'username email')
      .populate('tags', 'name color');

    if (!task) {
      return respond(res, 404, false, null, 'Task not found');
    }

    return respond(res, 200, true, task, 'Task updated successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid task ID format');
    }
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map((e) => e.message).join(', ');
      return respond(res, 400, false, null, msg);
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ────────────────────────────────────────────────────────────────────────────
// DELETE  — DELETE /api/tasks/:id
// SQL equivalent: DELETE FROM tasks WHERE id = $1
// ────────────────────────────────────────────────────────────────────────────
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) {
      return respond(res, 404, false, null, 'Task not found');
    }

    // 200 with a confirmation message (some APIs use 204 No Content — both are valid)
    return respond(res, 200, true, null, 'Task deleted successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid task ID format');
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

module.exports = { createTask, getAllTasks, getTaskById, updateTask, deleteTask };
