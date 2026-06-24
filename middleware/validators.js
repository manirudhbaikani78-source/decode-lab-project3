/**
 * middleware/validators.js
 * ─────────────────────────────────────────────────────────────
 * Express-validator validation chains for request body sanitization.
 *
 * WHY VALIDATE AT THE MIDDLEWARE LEVEL?
 *  The database should be the final source of truth, but we also want
 *  to reject obviously bad data BEFORE it ever reaches the model layer.
 *  This is "defense in depth" — two layers of protection:
 *    1. Express-validator (this file) — catches bad input early
 *    2. Mongoose schema validators     — catches anything that slips through
 *
 * INJECTION PROTECTION:
 *  Mongoose uses parameterized queries by design — user input is never
 *  concatenated into query strings. But sanitizing here adds extra safety
 *  by trimming whitespace, escaping HTML entities, etc.
 * ─────────────────────────────────────────────────────────────
 */

const { body } = require('express-validator');

// ── Task Validation Rules ────────────────────────────────────────────────────
const validateCreateTask = [
  body('title')
    .trim()
    .notEmpty().withMessage('Task title is required')
    .isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),

  body('status')
    .optional()
    .isIn(['pending', 'in_progress', 'completed'])
    .withMessage('Status must be: pending, in_progress, or completed'),

  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be: low, medium, or high'),

  body('dueDate')
    .optional({ nullable: true })
    .isISO8601().withMessage('Due date must be a valid ISO 8601 date'),

  body('user')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('User ID must be a valid MongoDB ObjectId'),

  body('tags')
    .optional()
    .isArray().withMessage('Tags must be an array'),

  body('tags.*')
    .optional()
    .isMongoId().withMessage('Each tag ID must be a valid MongoDB ObjectId'),
];

const validateUpdateTask = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),

  body('status')
    .optional()
    .isIn(['pending', 'in_progress', 'completed'])
    .withMessage('Status must be: pending, in_progress, or completed'),

  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be: low, medium, or high'),

  body('dueDate')
    .optional({ nullable: true })
    .isISO8601().withMessage('Due date must be a valid ISO 8601 date'),

  body('tags')
    .optional()
    .isArray().withMessage('Tags must be an array'),

  body('tags.*')
    .optional()
    .isMongoId().withMessage('Each tag ID must be a valid MongoDB ObjectId'),
];

// ── User Validation Rules ────────────────────────────────────────────────────
const validateCreateUser = [
  body('username')
    .trim()
    .notEmpty().withMessage('Username is required')
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3–30 characters')
    .isAlphanumeric().withMessage('Username must contain only letters and numbers'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),

  body('role')
    .optional()
    .isIn(['user', 'admin'])
    .withMessage('Role must be either "user" or "admin"'),
];

const validateUpdateUser = [
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3–30 characters')
    .isAlphanumeric().withMessage('Username must contain only letters and numbers'),

  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .optional()
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),

  body('role')
    .optional()
    .isIn(['user', 'admin'])
    .withMessage('Role must be either "user" or "admin"'),
];

// ── Tag Validation Rules ─────────────────────────────────────────────────────
const validateCreateTag = [
  body('name')
    .trim()
    .notEmpty().withMessage('Tag name is required')
    .isLength({ max: 50 }).withMessage('Tag name cannot exceed 50 characters'),

  body('color')
    .optional()
    .matches(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/)
    .withMessage('Color must be a valid hex code (e.g. #FF5733)'),
];

const validateUpdateTag = [
  body('name')
    .optional()
    .trim()
    .isLength({ max: 50 }).withMessage('Tag name cannot exceed 50 characters'),

  body('color')
    .optional()
    .matches(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/)
    .withMessage('Color must be a valid hex code (e.g. #FF5733)'),
];

// ── UserProfile Validation Rules ─────────────────────────────────────────────
const validateCreateProfile = [
  body('user')
    .notEmpty().withMessage('User ID is required')
    .isMongoId().withMessage('User ID must be a valid MongoDB ObjectId'),

  body('bio')
    .optional()
    .trim()
    .isLength({ max: 300 }).withMessage('Bio cannot exceed 300 characters'),

  body('avatarUrl')
    .optional()
    .trim()
    .isURL().withMessage('Avatar URL must be a valid URL'),

  body('age')
    .optional()
    .isInt({ min: 18, max: 120 }).withMessage('Age must be between 18 and 120'),

  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters'),
];

const validateUpdateProfile = [
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 300 }).withMessage('Bio cannot exceed 300 characters'),

  body('avatarUrl')
    .optional()
    .trim()
    .isURL().withMessage('Avatar URL must be a valid URL'),

  body('age')
    .optional()
    .isInt({ min: 18, max: 120 }).withMessage('Age must be between 18 and 120'),

  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters'),
];

module.exports = {
  validateCreateTask,
  validateUpdateTask,
  validateCreateUser,
  validateUpdateUser,
  validateCreateTag,
  validateUpdateTag,
  validateCreateProfile,
  validateUpdateProfile,
};
