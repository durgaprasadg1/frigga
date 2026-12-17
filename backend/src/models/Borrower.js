const mongoose = require('mongoose');

const borrowerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, maxlength: 30, default: undefined },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: undefined,
    },
    notes: { type: String, trim: true, maxlength: 1000, default: undefined },
  },
  { timestamps: true },
);

borrowerSchema.index({ userId: 1, name: 1 });

module.exports =
  mongoose.models.Borrower || mongoose.model('Borrower', borrowerSchema);
