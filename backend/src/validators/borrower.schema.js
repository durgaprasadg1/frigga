const { z } = require('zod');
const { objectIdSchema, paginationQuerySchema } = require('./common.schema');

const borrowerFields = {
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().max(254).optional(),
  notes: z.string().trim().max(1000).optional(),
};

const createBorrowerSchema = z.object(borrowerFields).strict();
const updateBorrowerSchema = z
  .object(borrowerFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });
const borrowerIdSchema = z.object({ id: objectIdSchema }).strict();
const listBorrowersSchema = paginationQuerySchema
  .extend({ q: z.string().trim().max(100).optional() })
  .strict();

module.exports = {
  createBorrowerSchema,
  updateBorrowerSchema,
  borrowerIdSchema,
  listBorrowersSchema,
};
