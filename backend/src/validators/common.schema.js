const { z } = require('zod');

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID');
const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().safe().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

module.exports = { objectIdSchema, paginationQuerySchema };
