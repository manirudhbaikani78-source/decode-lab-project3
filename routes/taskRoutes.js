/**
 * routes/taskRoutes.js
 * ─────────────────────────────────────────────────────────────
 * Maps HTTP endpoints to Task controller functions.
 * Uses express-validator middleware chains to sanitize input
 * BEFORE it reaches the controller logic.
 *
 * ROUTE TABLE:
 *  POST   /api/tasks       → createTask   (INSERT)
 *  GET    /api/tasks       → getAllTasks   (SELECT *)
 *  GET    /api/tasks/:id   → getTaskById  (SELECT WHERE)
 *  PUT    /api/tasks/:id   → updateTask   (UPDATE SET)
 *  DELETE /api/tasks/:id   → deleteTask   (DELETE WHERE)
 * ─────────────────────────────────────────────────────────────
 */

const express = require('express');
const router = express.Router();

const {
  createTask,
  getAllTasks,
  getTaskById,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');

const {
  validateCreateTask,
  validateUpdateTask,
} = require('../middleware/validators');

// ── Routes ───────────────────────────────────────────────────────────────────

router.route('/')
  .post(validateCreateTask, createTask)    // POST   /api/tasks  → CREATE (non-idempotent)
  .get(getAllTasks);                        // GET    /api/tasks  → READ ALL

router.route('/:id')
  .get(getTaskById)                        // GET    /api/tasks/:id  → READ ONE
  .put(validateUpdateTask, updateTask)     // PUT    /api/tasks/:id  → UPDATE (idempotent)
  .delete(deleteTask);                     // DELETE /api/tasks/:id  → DELETE

module.exports = router;
