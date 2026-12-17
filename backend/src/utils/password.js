const bcrypt = require('bcryptjs');

const { BCRYPT_COST: COST } = require('../config/security');

function hashPassword(password) {
  return bcrypt.hash(password, COST);
}

function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

module.exports = { hashPassword, comparePassword, COST };
