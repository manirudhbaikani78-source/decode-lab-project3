/**
 * routes/userRoutes.js
 * ─────────────────────────────────────────────────────────────
 * Maps HTTP endpoints to User and UserProfile controller functions.
 *
 * ROUTE TABLE:
 *  POST   /api/users              → createUser    (INSERT user)
 *  GET    /api/users              → getAllUsers    (SELECT * users)
 *  GET    /api/users/:id          → getUserById   (SELECT WHERE + profile + task count)
 *  PUT    /api/users/:id          → updateUser    (UPDATE SET user)
 *  DELETE /api/users/:id          → deleteUser    (DELETE user + cascade profile/tasks)
 *
 *  POST   /api/users/:id/profile  → createProfile (INSERT profile — 1:1)
 *  GET    /api/users/:id/profile  → getProfile    (SELECT profile by user FK)
 *  PUT    /api/users/:id/profile  → updateProfile (UPDATE profile)
 * ─────────────────────────────────────────────────────────────
 */

const express = require('express');
const router = express.Router();

const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  createProfile,
  getProfile,
  updateProfile,
} = require('../controllers/userController');

const {
  validateCreateUser,
  validateUpdateUser,
  validateCreateProfile,
  validateUpdateProfile,
} = require('../middleware/validators');

// ── User Routes ──────────────────────────────────────────────────────────────

router.route('/')
  .post(validateCreateUser, createUser)
  .get(getAllUsers);

router.route('/:id')
  .get(getUserById)
  .put(validateUpdateUser, updateUser)
  .delete(deleteUser);

// ── UserProfile Routes (nested under /users/:id/profile) ─────────────────────
// This nesting reflects the 1:1 relationship: a profile belongs to a user.

router.route('/:id/profile')
  .post(validateCreateProfile, createProfile)
  .get(getProfile)
  .put(validateUpdateProfile, updateProfile);

module.exports = router;
