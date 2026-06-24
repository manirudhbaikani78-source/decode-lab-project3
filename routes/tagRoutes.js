/**
 * routes/tagRoutes.js
 * ─────────────────────────────────────────────────────────────
 * Maps HTTP endpoints to Tag controller functions.
 *
 * ROUTE TABLE:
 *  POST   /api/tags       → createTag   (INSERT)
 *  GET    /api/tags       → getAllTags   (SELECT *)
 *  GET    /api/tags/:id   → getTagById  (SELECT WHERE + M:M task count)
 *  PUT    /api/tags/:id   → updateTag   (UPDATE SET)
 *  DELETE /api/tags/:id   → deleteTag   (DELETE + $pull from Task.tags)
 * ─────────────────────────────────────────────────────────────
 */

const express = require('express');
const router = express.Router();

const {
  createTag,
  getAllTags,
  getTagById,
  updateTag,
  deleteTag,
} = require('../controllers/tagController');

const {
  validateCreateTag,
  validateUpdateTag,
} = require('../middleware/validators');

// ── Routes ───────────────────────────────────────────────────────────────────

router.route('/')
  .post(validateCreateTag, createTag)
  .get(getAllTags);

router.route('/:id')
  .get(getTagById)
  .put(validateUpdateTag, updateTag)
  .delete(deleteTag);

module.exports = router;
