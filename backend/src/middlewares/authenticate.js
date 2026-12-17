const AppError = require('../utils/AppError');
const { COOKIE_NAME } = require('../utils/authCookie');
const { verifyToken } = require('../utils/token');

module.exports = function authenticate(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) {
    return next(
      new AppError(401, 'UNAUTHENTICATED', 'Authentication is required'),
    );
  }

  try {
    const payload = verifyToken(token);
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new Error('Invalid token subject');
    }
    req.user = { userId: payload.sub };
    return next();
  } catch {
    return next(
      new AppError(401, 'UNAUTHENTICATED', 'Authentication is required'),
    );
  }
};
