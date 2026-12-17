const AppError = require('../utils/AppError');

function assertSafeKeys(value) {
  if (Array.isArray(value)) {
    value.forEach(assertSafeKeys);
    return;
  }
  if (value === null || typeof value !== 'object') {
    return;
  }

  for (const [key, nestedValue] of Object.entries(value)) {
    if (key.startsWith('$') || key.includes('.')) {
      throw new AppError(400, 'INVALID_KEY', 'Request contains an invalid key');
    }
    assertSafeKeys(nestedValue);
  }
}

module.exports = function sanitize(req, res, next) {
  try {
    assertSafeKeys(req.body);
    assertSafeKeys(req.query);
    next();
  } catch (error) {
    next(error);
  }
};
