const User = require('../models/User');

class UserRepository {
  async create(user) {
    return User.create(user);
  }

  async findByEmail(email) {
    return User.findOne({ email }).select('+passwordHash').exec();
  }

  async findById(userId) {
    return User.findById(userId).select('-passwordHash').exec();
  }

  async findByIdForPasswordChange(userId) {
    return User.findById(userId).select('+passwordHash').exec();
  }

  async recordFailedLogin(userId) {
    const user = await User.findOneAndUpdate(
      { _id: userId },
      { $inc: { failedLoginAttempts: 1 } },
      { new: true },
    )
      .select('+passwordHash')
      .exec();

    if (user && user.failedLoginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();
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
    )
      .select('-passwordHash')
      .exec();
  }

  async updatePassword(userId, passwordHash) {
    return User.updateOne(
      { _id: userId },
      { $set: { passwordHash, failedLoginAttempts: 0, lockUntil: null } },
    ).exec();
  }
}

module.exports = UserRepository;
