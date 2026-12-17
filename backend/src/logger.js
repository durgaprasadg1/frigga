const pino = require('pino');
const env = require('./config/env');

module.exports = pino({
  level:
    env.NODE_ENV === 'test'
      ? 'silent'
      : env.NODE_ENV === 'production'
        ? 'info'
        : 'debug',
  redact: [
    'req.headers.cookie',
    'req.headers.authorization',
    'res.headers["set-cookie"]',
  ],
});
