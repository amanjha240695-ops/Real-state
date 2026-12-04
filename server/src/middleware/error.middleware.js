import { ApiError } from '../utils/ApiError.js';

const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    if (error.name === 'CastError') {
      error = new ApiError(400, `Invalid ${error.path || 'resource'} ID format.`);
    } else if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || 'field';
      error = new ApiError(409, `Duplicate value for ${field}. This record already exists.`);
    } else if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors || {}).map((e) => e.message);
      error = new ApiError(400, messages.join(', ') || 'Validation failed', messages);
    } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      error = new ApiError(401, 'Session expired or invalid token. Please sign in again.');
    } else {
      const statusCode = error.statusCode || 500;
      const message = statusCode >= 500 ? 'Internal Server Error' : error.message;
      error = new ApiError(statusCode, message, error?.errors || [], err.stack);
    }
  }

  const response = {
    statusCode: error.statusCode,
    success: false,
    message: error.message,
    errors: error.errors,
    ...(process.env.NODE_ENV === 'development' &&
      error.statusCode >= 500 && { stack: error.stack }),
  };

  return res.status(error.statusCode).json(response);
};

export { errorHandler };