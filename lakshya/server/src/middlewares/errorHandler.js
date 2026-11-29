import logger from '../config/logger.js';
import { error } from '../utils/response.js';

// Mongoose duplicate key error
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  return { message: `${field} '${value}' is already registered`, statusCode: 409 };
};

// Mongoose validation error
const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map((e) => e.message);
  return { message: messages.join('. '), statusCode: 400 };
};

// Mongoose cast error
const handleCastError = (err) => ({
  message: `Invalid value for field '${err.path}'`,
  statusCode: 400,
});

const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  logger.error(err);

  if (err.code === 11000) {
    const { message, statusCode } = handleDuplicateKeyError(err);
    return error(res, message, statusCode);
  }
  if (err.name === 'ValidationError') {
    const { message, statusCode } = handleValidationError(err);
    return error(res, message, statusCode);
  }
  if (err.name === 'CastError') {
    const { message, statusCode } = handleCastError(err);
    return error(res, message, statusCode);
  }

  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : err.message;
  return error(res, message, statusCode);
};

export default errorHandler;
