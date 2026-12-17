const AppError = require('../utils/AppError');
const defaultPassword = require('../utils/password');
const { publicUser } = require('./auth.service');

class UserService {
  constructor(userRepository, password = defaultPassword) {
    this.userRepository = userRepository;
    this.password = password;
  }

  async updateName(userId, name) {
    const user = await this.userRepository.updateProfile(userId, name.trim());
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User was not found');
    }
    return publicUser(user);
  }

  async changePassword(userId, { currentPassword, newPassword }) {
    const user = await this.userRepository.findByIdForPasswordChange(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User was not found');
    }
    if (
      !(await this.password.comparePassword(currentPassword, user.passwordHash))
    ) {
      throw new AppError(
        401,
        'INVALID_CURRENT_PASSWORD',
        'Current password is incorrect',
      );
    }
    if (await this.password.comparePassword(newPassword, user.passwordHash)) {
      throw new AppError(
        400,
        'PASSWORD_REUSE',
        'New password must be different from the current password',
      );
    }
    await this.userRepository.updatePassword(
      userId,
      await this.password.hashPassword(newPassword),
    );
    return { message: 'Password changed successfully' };
  }
}

module.exports = UserService;
