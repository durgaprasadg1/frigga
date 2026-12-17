const UserRepository = require('./repositories/user.repository');
const { AuthService } = require('./services/auth.service');
const UserService = require('./services/user.service');

const userRepository = new UserRepository();

module.exports = {
  authService: new AuthService(userRepository),
  userService: new UserService(userRepository),
};
