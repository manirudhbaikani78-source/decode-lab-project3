/**
 * controllers/userController.js
 * ─────────────────────────────────────────────────────────────
 * CRUD operations for Users and their 1:1 UserProfile.
 *
 * This controller manages two related collections:
 *  • User        — core account data (username, email, password, role)
 *  • UserProfile — extended profile data (bio, avatar, age, location)
 *
 * The 1:1 relationship is enforced at the schema level:
 *  UserProfile.user has `unique: true`, so MongoDB will reject any
 *  attempt to create two profiles for the same user.
 *
 * HTTP ↔ CRUD MAPPING:
 * ┌─────────────────────┬─────────┬───────────────────────────────────┐
 * │ Operation           │ Method  │ Route                             │
 * ├─────────────────────┼─────────┼───────────────────────────────────┤
 * │ Create User         │ POST    │ POST /api/users                   │
 * │ Get All Users       │ GET     │ GET  /api/users                   │
 * │ Get User by ID      │ GET     │ GET  /api/users/:id               │
 * │ Update User         │ PUT     │ PUT  /api/users/:id               │
 * │ Delete User         │ DELETE  │ DELETE /api/users/:id             │
 * │ Create Profile      │ POST    │ POST /api/users/:id/profile       │
 * │ Get Profile         │ GET     │ GET  /api/users/:id/profile       │
 * │ Update Profile      │ PUT     │ PUT  /api/users/:id/profile       │
 * └─────────────────────┴─────────┴───────────────────────────────────┘
 * ─────────────────────────────────────────────────────────────
 */

const { validationResult } = require('express-validator');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const Task = require('../models/Task');

// ── Helper: consistent response shape ────────────────────────────────────────
const respond = (res, statusCode, success, data = null, message = '') => {
  return res.status(statusCode).json({ success, data, message });
};

// ═══════════════════════════════════════════════════════════════════════════════
//  USER CRUD
// ═══════════════════════════════════════════════════════════════════════════════

// ── CREATE USER — POST /api/users ────────────────────────────────────────────
// NON-IDEMPOTENT: each call creates a new user (unless unique constraint fires)
const createUser = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return respond(res, 400, false, null, errors.array()[0].msg);
  }

  try {
    const { username, email, password, role } = req.body;

    const user = await User.create({ username, email, password, role });

    // Remove password from the response object
    const userObj = user.toObject();
    delete userObj.password;

    return respond(res, 201, true, userObj, 'User created successfully');
  } catch (error) {
    // Duplicate key error (unique constraint violated — email or username)
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue).join(', ');
      return respond(res, 409, false, null, `Duplicate value for: ${field}`);
    }
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map((e) => e.message).join(', ');
      return respond(res, 400, false, null, msg);
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── GET ALL USERS — GET /api/users ───────────────────────────────────────────
const getAllUsers = async (req, res) => {
  try {
    // Note: password field has `select: false` in the schema, so it's excluded automatically
    const users = await User.find().sort({ createdAt: -1 });

    return respond(res, 200, true, users, `${users.length} user(s) found`);
  } catch (error) {
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── GET USER BY ID — GET /api/users/:id ──────────────────────────────────────
// Also returns the user's profile (1:1) and task count (1:Many preview)
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return respond(res, 404, false, null, 'User not found');
    }

    // Fetch the 1:1 profile and 1:Many task count for a richer response
    const profile = await UserProfile.findOne({ user: req.params.id });
    const taskCount = await Task.countDocuments({ user: req.params.id });

    return respond(res, 200, true, {
      user,
      profile: profile || null,
      taskCount,
    }, 'User retrieved successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid user ID format');
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── UPDATE USER — PUT /api/users/:id ─────────────────────────────────────────
// IDEMPOTENT: repeating the same update yields the same result
const updateUser = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return respond(res, 400, false, null, errors.array()[0].msg);
  }

  try {
    const { username, email, password, role } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { username, email, password, role },
      { new: true, runValidators: true }
    );

    if (!user) {
      return respond(res, 404, false, null, 'User not found');
    }

    return respond(res, 200, true, user, 'User updated successfully');
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue).join(', ');
      return respond(res, 409, false, null, `Duplicate value for: ${field}`);
    }
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid user ID format');
    }
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map((e) => e.message).join(', ');
      return respond(res, 400, false, null, msg);
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── DELETE USER — DELETE /api/users/:id ──────────────────────────────────────
// Also cleans up the user's profile and tasks (cascading delete)
const deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return respond(res, 404, false, null, 'User not found');
    }

    // Cascade delete: remove the user's profile and tasks
    // In SQL, this would be: ON DELETE CASCADE
    await UserProfile.deleteOne({ user: req.params.id });
    await Task.deleteMany({ user: req.params.id });

    return respond(res, 200, true, null, 'User and associated data deleted successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid user ID format');
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
//  USER PROFILE CRUD (1:1 relationship)
// ═══════════════════════════════════════════════════════════════════════════════

// ── CREATE PROFILE — POST /api/users/:id/profile ─────────────────────────────
const createProfile = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return respond(res, 400, false, null, errors.array()[0].msg);
  }

  try {
    // First, verify the user exists
    const userExists = await User.findById(req.params.id);
    if (!userExists) {
      return respond(res, 404, false, null, 'User not found');
    }

    const { bio, avatarUrl, age, location } = req.body;

    const profile = await UserProfile.create({
      user: req.params.id, // FK reference to the user
      bio,
      avatarUrl,
      age,
      location,
    });

    return respond(res, 201, true, profile, 'Profile created successfully');
  } catch (error) {
    // Duplicate key on `user` field → 1:1 constraint violated
    if (error.code === 11000) {
      return respond(res, 409, false, null, 'Profile already exists for this user (1:1 constraint)');
    }
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map((e) => e.message).join(', ');
      return respond(res, 400, false, null, msg);
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── GET PROFILE — GET /api/users/:id/profile ─────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const profile = await UserProfile.findOne({ user: req.params.id })
      .populate('user', 'username email role'); // JOIN-like population

    if (!profile) {
      return respond(res, 404, false, null, 'Profile not found for this user');
    }

    return respond(res, 200, true, profile, 'Profile retrieved successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid user ID format');
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

// ── UPDATE PROFILE — PUT /api/users/:id/profile ──────────────────────────────
const updateProfile = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return respond(res, 400, false, null, errors.array()[0].msg);
  }

  try {
    const { bio, avatarUrl, age, location } = req.body;

    const profile = await UserProfile.findOneAndUpdate(
      { user: req.params.id },
      { bio, avatarUrl, age, location },
      { new: true, runValidators: true }
    ).populate('user', 'username email role');

    if (!profile) {
      return respond(res, 404, false, null, 'Profile not found for this user');
    }

    return respond(res, 200, true, profile, 'Profile updated successfully');
  } catch (error) {
    if (error.name === 'CastError') {
      return respond(res, 400, false, null, 'Invalid user ID format');
    }
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map((e) => e.message).join(', ');
      return respond(res, 400, false, null, msg);
    }
    return respond(res, 500, false, null, 'Server error: ' + error.message);
  }
};

module.exports = {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  createProfile,
  getProfile,
  updateProfile,
};
