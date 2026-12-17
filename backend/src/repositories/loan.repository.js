const mongoose = require('mongoose');
const Loan = require('../models/Loan');
const { escapeRegex } = require('../utils');

function getLoanFilter(userId, { status, q, borrowerId } = {}, now = new Date()) {
  const filter = { userId };
  if (borrowerId) {
    filter.borrowerId = borrowerId;
  }
  if (q) {
    filter.itemName = new RegExp(escapeRegex(q), 'i');
  }

  if (status === 'ACTIVE') {
    filter.status = 'ACTIVE';
  } else if (status === 'RETURNED') {
    filter.status = 'RETURNED';
  } else if (status === 'OVERDUE') {
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    filter.status = 'ACTIVE';
    filter.dueOn = mongoose.trusted({ $lt: startOfToday });
  }
  return filter;
}

class LoanRepository {
  async create(userId, data) {
    return Loan.create({ ...data, userId });
  }

  async findById(userId, loanId) {
    return Loan.findOne({ _id: loanId, userId })
      .populate('borrowerId', 'name')
      .exec();
  }

  async list(userId, options) {
    const filter = getLoanFilter(userId, options);
    const [items, total] = await Promise.all([
      Loan.find(filter)
        .populate('borrowerId', 'name')
        .sort({ dueOn: 1, _id: 1 })
        .skip(options.skip)
        .limit(options.limit)
        .exec(),
      Loan.countDocuments(filter).exec(),
    ]);
    return { items, total };
  }

  async update(userId, loanId, data) {
    return Loan.findOneAndUpdate(
      { _id: loanId, userId },
      { $set: data },
      { new: true, runValidators: true },
    )
      .populate('borrowerId', 'name')
      .exec();
  }

  async markReturned(userId, loanId, returnedOn = new Date()) {
    return Loan.findOneAndUpdate(
      { _id: loanId, userId, status: 'ACTIVE' },
      { $set: { status: 'RETURNED', returnedOn } },
      { new: true },
    )
      .populate('borrowerId', 'name')
      .exec();
  }

  async delete(userId, loanId) {
    return Loan.findOneAndDelete({ _id: loanId, userId }).exec();
  }

  async countActiveByBorrower(userId, borrowerId) {
    return Loan.countDocuments({
      userId,
      borrowerId,
      status: 'ACTIVE',
    }).exec();
  }

  async belongsToUser(userId, loanId) {
    return Loan.exists({ _id: loanId, userId });
  }

  async getDashboardCounts(userId, startOfToday) {
    const [counts] = await Loan.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          active: { $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] } },
          overdue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', 'ACTIVE'] },
                    { $lt: ['$dueOn', startOfToday] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          returned: { $sum: { $cond: [{ $eq: ['$status', 'RETURNED'] }, 1, 0] } },
        },
      },
    ]).exec();
    return counts || { active: 0, overdue: 0, returned: 0 };
  }

  async listDueSoon(userId, startOfToday, sevenDaysFromToday) {
    return Loan.find({
      userId,
      status: 'ACTIVE',
      dueOn: { $gte: startOfToday, $lte: sevenDaysFromToday },
    })
      .populate('borrowerId', 'name')
      .sort({ dueOn: 1, _id: 1 })
      .exec();
  }
}

module.exports = LoanRepository;
module.exports.getLoanFilter = getLoanFilter;
