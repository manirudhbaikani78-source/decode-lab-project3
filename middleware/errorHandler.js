/**
 * middleware/errorHandler.js
 * ─────────────────────────────────────────────────────────────
 * Centralized error-handling middleware for the Express app.
 *
 * Two handlers:
 *  1. notFound     → catches requests to routes that don't exist (404)
 *  2. errorHandler → catches all errors that bubble up from controllers
 *
 * WHY CENTRALIZED ERROR HANDLING?
 *  Without this, every controller must duplicate try/catch error formatting.
 *  With this, controllers can just call next(error) and the middleware
 *  consistently formats the error response.
 *
 * IMPORTANT: These MUST be registered AFTER all routes in server.js.
 * Express only invokes 4-parameter middleware (err, req, res, next)
 * when an error has been passed via next(err).
 * ─────────────────────────────────────────────────────────────
 */

// ── 404 — Not Found ─────────────────────────────────────────────────────────
// This fires when no route matched the incoming request.
// It creates an error and passes it to the next middleware (errorHandler).
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// ── Global Error Handler ────────────────────────────────────────────────────
// Catches ALL errors: thrown in controllers, Mongoose validation, cast errors, etc.
// In production, we hide internal details from the client for security.
const errorHandler = (err, req, res, next) => {
  // Sometimes Express sets a 200 status before throwing — override to 500
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;

  // Mongoose Validation Error → 400 Bad Request
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      data: null,
      message: messages.join(', '),
    });
  }

  // Mongoose CastError (invalid ObjectId format) → 400 Bad Request
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Invalid ID format',
    });
  }

  // MongoDB Duplicate Key Error (e.g., unique constraint violated) → 409 Conflict
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue).join(', ');
    return res.status(409).json({
      success: false,
      data: null,
      message: `Duplicate value for field(s): ${field}. This value already exists.`,
    });
  }

  // Generic fallback
  res.status(statusCode).json({
    success: false,
    data: null,
    message: err.message || 'Internal Server Error',
    // Only include stack traces in development — never in production
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
