const Borrower = require('../models/Borrower');
const { escapeRegex, buildUpdateOps } = require('../utils');

class BorrowerRepository {
  async create(userId, data) {
    return Borrower.create({ ...data, userId });
  }

  async findById(userId, borrowerId) {
    return Borrower.findOne({ _id: borrowerId, userId }).exec();
  }

  async list(userId, { limit, skip, q }) {
    const filter = { userId };
    if (q) {
      filter.name = new RegExp(escapeRegex(q), 'i');
    }

    const [items, total] = await Promise.all([
      Borrower.find(filter)
        .sort({ name: 1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      Borrower.countDocuments(filter).exec(),
    ]);
    return { items, total };
  }

  async update(userId, borrowerId, data) {
    return Borrower.findOneAndUpdate(
      { _id: borrowerId, userId },
      buildUpdateOps(data),
      { new: true, runValidators: true },
    ).exec();
  }

  async delete(userId, borrowerId) {
    return Borrower.findOneAndDelete({ _id: borrowerId, userId }).exec();
  }
}

module.exports = BorrowerRepository;
