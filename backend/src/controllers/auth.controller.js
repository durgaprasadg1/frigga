const { authService } = require('../container');
const { setAuthCookie, clearAuthCookie } = require('../utils/authCookie');
const { sendData } = require('../utils/responses');

async function register(req, res) {
  const user = await authService.register(req.body);
  return sendData(res, user, 201);
}

async function login(req, res) {
  const result = await authService.login(req.body);
  setAuthCookie(res, result.token);
  return sendData(res, result.user);
}

function logout(req, res) {
  clearAuthCookie(res);
  return sendData(res, { message: 'Logged out successfully' });
}

async function me(req, res) {
  return sendData(res, await authService.me(req.user.userId));
}

module.exports = { register, login, logout, me };
