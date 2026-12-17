const User = require('../models/User');

const { MAX_FAILED_LOGINS, LOCK_DURATION_MS } = require('../config/security');

class UserRepository {
  async create(user) {
    return User.create(user);
  }

  async findByEmail(email) {
    return User.findOne({ email }).select('+passwordHash').exec();
  }

  async findById(userId) {
    return User.findById(userId).exec();
  }

  async findByIdForPasswordChange(userId) {
    return User.findById(userId).select('+passwordHash').exec();
  }

  // $inc is atomic, so concurrent bad logins cannot lose a count. The lock is
  // then applied with a conditional update rather than read-modify-write.
  async recordFailedLogin(userId) {
    const user = await User.findOneAndUpdate(
      { _id: userId },
      { $inc: { failedLoginAttempts: 1 } },
      { new: true },
    ).exec();

    if (user && user.failedLoginAttempts >= MAX_FAILED_LOGINS) {
      const lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      await User.updateOne({ _id: userId }, { $set: { lockUntil } }).exec();
      user.lockUntil = lockUntil;
    }

    return user;
  }

  async resetFailedLogins(userId) {
    return User.updateOne(
      { _id: userId },
      { $set: { failedLoginAttempts: 0, lockUntil: null } },
    ).exec();
  }

  async updateProfile(userId, name) {
    return User.findByIdAndUpdate(
      userId,
      { $set: { name } },
      { new: true, runValidators: true },
    ).exec();
  }

  async updatePassword(userId, passwordHash) {
    return User.updateOne(
      { _id: userId },
      { $set: { passwordHash, failedLoginAttempts: 0, lockUntil: null } },
    ).exec();
  }
}

module.exports = UserRepository;
