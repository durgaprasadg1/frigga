const { rateLimit } = require('express-rate-limit');
const { sendError } = require('../utils/responses');

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (req, res) =>
    sendError(res, 429, 'RATE_LIMITED', 'Too many authentication attempts; try again later'),
});

module.exports = { authRateLimiter };
