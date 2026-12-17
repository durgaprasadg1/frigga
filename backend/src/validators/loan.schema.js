const { z } = require('zod');
const { CATEGORIES } = require('../models/Loan');
const { objectIdSchema, paginationQuerySchema } = require('./common.schema');

const loanFields = {
  borrowerId: objectIdSchema,
  itemName: z.string().trim().min(1).max(120),
  category: z.enum(CATEGORIES),
  description: z.string().trim().max(1000).optional(),
  lentOn: z.coerce.date(),
  dueOn: z.coerce.date(),
};

const createLoanSchema = z
  .object(loanFields)
  .strict()
  .refine((value) => value.dueOn >= value.lentOn, {
    path: ['dueOn'],
    message: 'Due date must be on or after the lent date',
  });

const updateLoanSchema = z
  .object({
    borrowerId: loanFields.borrowerId.optional(),
    itemName: loanFields.itemName.optional(),
    category: loanFields.category.optional(),
    description: loanFields.description,
    lentOn: loanFields.lentOn.optional(),
    dueOn: loanFields.dueOn.optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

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
