const bcrypt = require('bcryptjs');

const COST = 12;

function hashPassword(password) {
  return bcrypt.hash(password, COST);
}

function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

module.exports = { hashPassword, comparePassword, COST };
