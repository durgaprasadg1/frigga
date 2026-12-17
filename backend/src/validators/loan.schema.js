const { z } = require('zod');
const { CATEGORIES } = require('../models/Loan');
const {
  objectIdSchema,
  dateSchema,
  optionalText,
  clearableText,
  paginationQuerySchema,
} = require('./common.schema');

const baseFields = {
  borrowerId: objectIdSchema,
  itemName: z.string().trim().min(1).max(120),
  category: z.enum(CATEGORIES),
  lentOn: dateSchema,
  dueOn: dateSchema,
};

const createLoanSchema = z
  .object({ ...baseFields, description: optionalText(1000) })
  .strict()
  .refine((value) => value.dueOn >= value.lentOn, {
    path: ['dueOn'],
    message: 'Due date must be on or after the lent date',
  });

const updateLoanSchema = z
  .object({
    borrowerId: baseFields.borrowerId.optional(),
    itemName: baseFields.itemName.optional(),
    category: baseFields.category.optional(),
    description: clearableText(1000),
    lentOn: baseFields.lentOn.optional(),
    dueOn: baseFields.dueOn.optional(),
  })
  .strict()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    {
      message: 'At least one field must be provided',
    },
  );

const loanIdSchema = z.object({ id: objectIdSchema }).strict();
const listLoansSchema = paginationQuerySchema
  .extend({
    q: z.string().trim().max(120).optional(),
    status: z.enum(['ACTIVE', 'OVERDUE', 'RETURNED']).optional(),
    borrowerId: objectIdSchema.optional(),
  })
  .strict();

module.exports = {
  createLoanSchema,
  updateLoanSchema,
  loanIdSchema,
  listLoansSchema,
};
