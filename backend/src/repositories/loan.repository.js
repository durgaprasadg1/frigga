const mongoose = require('mongoose');
const Loan = require('../models/Loan');
const { escapeRegex, startOfUtcDay, buildUpdateOps } = require('../utils');

function getLoanFilter(
  userId,
  { status, q, borrowerId } = {},
  now = new Date(),
) {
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
    filter.status = 'ACTIVE';
    filter.dueOn = mongoose.trusted({ $lt: startOfUtcDay(now) });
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

  // Only ACTIVE loans can change; the status check is part of the filter so it
  // stays correct even if the loan is returned between read and write.
  async update(userId, loanId, data) {
    return Loan.findOneAndUpdate(
      { _id: loanId, userId, status: 'ACTIVE' },
      buildUpdateOps(data),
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

  async getDashboardCounts(userId, startOfToday) {
    // aggregate() does not cast ids like find() does, so convert explicitly.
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
          returned: {
            $sum: { $cond: [{ $eq: ['$status', 'RETURNED'] }, 1, 0] },
          },
        },
      },
    ]).exec();
    return {
      active: counts?.active ?? 0,
      overdue: counts?.overdue ?? 0,
      returned: counts?.returned ?? 0,
    };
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
