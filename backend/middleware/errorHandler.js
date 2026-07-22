/**
 * Error Handling Middleware
 * Centralised error handler for all routes
 */

/**
 * Custom API Error class
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Async wrapper — eliminates try/catch boilerplate in route handlers
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

/**
 * Handle Sequelize validation errors
 */
const handleValidationError = (err) => {
  const messages = err.errors.map(e => e.message);
  return new AppError(`Validation failed: ${messages.join('. ')}`, 400);
};

/**
 * Handle duplicate DB entries
 */
const handleUniqueConstraintError = (err) => {
  const field = err.fields ? Object.keys(err.fields)[0] : 'field';
  return new AppError(`Duplicate value for ${field}. Please use a different value.`, 409);
};

/**
 * Global error handler
 */
const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Handle known Sequelize errors
  if (err.name === 'SequelizeValidationError') {
    err = handleValidationError(err);
  }
  if (err.name === 'SequelizeUniqueConstraintError') {
    err = handleUniqueConstraintError(err);
  }

  // Log server errors
  if (err.statusCode >= 500) {
    console.error('💥 Server Error:', err);
  }

  // API response
  if (req.path.startsWith('/api/')) {
    return res.status(err.statusCode).json({
      success: false,
      status: err.status,
      message: err.isOperational ? err.message : 'Something went wrong. Please try again.',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
  }

  // Page response for non-API routes
  return res.status(err.statusCode).type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Error ${err.statusCode}</title>
  <style>body{font-family:Arial,sans-serif;padding:2rem;color:#111}</style>
</head>
<body>
  <h1>Error ${err.statusCode}</h1>
  <p>${err.isOperational ? err.message : 'Something went wrong.'}</p>
</body>
</html>`);
};

/**
 * 404 handler for unmatched routes
 */
const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404));
};

module.exports = { AppError, catchAsync, globalErrorHandler, notFoundHandler };
