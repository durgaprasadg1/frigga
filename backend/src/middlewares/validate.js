const AppError = require('../utils/AppError');

module.exports = function validate(schema) {
  return function validateRequest(req, res, next) {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', details),
      );
    }

    req.body = result.data;
    return next();
  };
};
