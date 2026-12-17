const mongoose = require('mongoose');

const CATEGORIES = ['BOOK', 'GADGET', 'CLOTHING', 'MONEY', 'OTHER'];
const STATUSES = ['ACTIVE', 'RETURNED'];

const loanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    borrowerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Borrower',
      required: true,
    },
    itemName: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: CATEGORIES, required: true },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: undefined,
    },
    lentOn: { type: Date, required: true },
    dueOn: { type: Date, required: true },
    returnedOn: { type: Date, default: undefined },
    status: { type: String, enum: STATUSES, default: 'ACTIVE', required: true },
  },
  { timestamps: true },
);

loanSchema.index({ userId: 1, status: 1, dueOn: 1 });
loanSchema.index({ userId: 1, borrowerId: 1 });

module.exports = mongoose.models.Loan || mongoose.model('Loan', loanSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.STATUSES = STATUSES;
