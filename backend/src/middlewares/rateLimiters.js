const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');
const { sendError } = require('../utils/responses');

const globalRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    sendError(res, 429, 'RATE_LIMITED', 'Too many requests; try again later'),
});

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (req, res) =>
    sendError(
      res,
      429,
      'RATE_LIMITED',
      'Too many authentication attempts; try again later',
    ),
});

module.exports = { globalRateLimiter, authRateLimiter };
