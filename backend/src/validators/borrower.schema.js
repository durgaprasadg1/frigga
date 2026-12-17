const { z } = require('zod');
const {
  objectIdSchema,
  optionalText,
  clearableText,
  paginationQuerySchema,
} = require('./common.schema');

const name = z.string().trim().min(1).max(100);
const withEmail = (schema) => schema.email();

const createBorrowerSchema = z
  .object({
    name,
    phone: optionalText(30),
    email: optionalText(254, withEmail),
    notes: optionalText(1000),
  })
  .strict();

// On update, a blank value or `null` clears an optional field; omitting it
// leaves the field unchanged.
const updateBorrowerSchema = z
  .object({
    name: name.optional(),
    phone: clearableText(30),
    email: clearableText(254, withEmail),
    notes: clearableText(1000),
  })
  .strict()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    {
      message: 'At least one field must be provided',
    },
  );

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
