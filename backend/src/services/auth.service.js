const AppError = require('../utils/AppError');
const defaultPassword = require('../utils/password');
const defaultToken = require('../utils/token');

const GENERIC_LOGIN_ERROR = 'Invalid email or password';

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

class AuthService {
  constructor(userRepository, password = defaultPassword, token = defaultToken) {
    this.userRepository = userRepository;
    this.password = password;
    this.token = token;
  }

  async register({ name, email, password }) {
    const passwordHash = await this.password.hashPassword(password);
    try {
      const user = await this.userRepository.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash,
      });
      return publicUser(user);
    } catch (error) {
      if (error.code === 11000) {
        throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists');
      }
      throw error;
    }
  }

  async login({ email, password }) {
    const user = await this.userRepository.findByEmail(email.trim().toLowerCase());
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', GENERIC_LOGIN_ERROR);
    }
    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      throw new AppError(423, 'ACCOUNT_LOCKED', 'Too many failed attempts; try again later');
    }

    const matches = await this.password.comparePassword(password, user.passwordHash);
    if (!matches) {
      const updatedUser = await this.userRepository.recordFailedLogin(user._id);
      if (updatedUser && updatedUser.failedLoginAttempts >= 5) {
        throw new AppError(423, 'ACCOUNT_LOCKED', 'Too many failed attempts; try again later');
      }
      throw new AppError(401, 'INVALID_CREDENTIALS', GENERIC_LOGIN_ERROR);
    }

    await this.userRepository.resetFailedLogins(user._id);
    return {
      user: publicUser(user),
      token: this.token.signToken(user._id),
    };
  }

  async me(userId) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Authentication is required');
    }
    return publicUser(user);
  }
}

module.exports = { AuthService, GENERIC_LOGIN_ERROR, publicUser };
