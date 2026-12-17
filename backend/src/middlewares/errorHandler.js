const env = require('../config/env');
const logger = require('../logger');
const AppError = require('../utils/AppError');
const { sendError } = require('../utils/responses');

module.exports = function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === 'entity.too.large') {
    return sendError(
      res,
      413,
      'PAYLOAD_TOO_LARGE',
      'Request body exceeds the 10 KB limit',
    );
  }
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return sendError(
      res,
      400,
      'INVALID_JSON',
      'Request body must be valid JSON',
    );
  }
  if (error instanceof AppError) {
    return sendError(
      res,
      error.statusCode,
      error.code,
      error.message,
      error.details,
    );
  }

  logger.error({ err: error }, 'Unhandled request error');
  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected error occurred'
      : error.message;
  return sendError(res, 500, 'INTERNAL_ERROR', message);
};
