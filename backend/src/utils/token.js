const jwt = require('jsonwebtoken');
const env = require('../config/env');

const TOKEN_TTL_SECONDS = 2 * 60 * 60;

function signToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: TOKEN_TTL_SECONDS,
    algorithm: 'HS256',
  });
}

function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  });
}

module.exports = { signToken, verifyToken, TOKEN_TTL_SECONDS };
