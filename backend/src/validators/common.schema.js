const { z } = require('zod');

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID');

// Accepts "2026-03-19" or a full ISO-8601 timestamp, and nothing else, so odd
// strings like "1" or "next week" are not silently turned into dates.
const ISO_DATE =
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2}))?$/;
const dateSchema = z
  .string()
  .regex(ISO_DATE, 'Use an ISO date such as 2026-03-19')
  .pipe(z.coerce.date());

const isBlank = (value) => typeof value === 'string' && value.trim() === '';

/**
 * Optional free-text field for create requests. A blank string is treated as
 * "not provided" so forms that submit empty inputs do not fail validation.
 */
function optionalText(max, refine = (schema) => schema) {
  return z.preprocess(
    (value) => (isBlank(value) ? undefined : value),
    refine(z.string().trim().max(max)).optional(),
  );
}

/**
 * Optional free-text field for update requests. A blank string or `null`
 * clears the stored value (returned as `null`); omitting it changes nothing.
 */
function clearableText(max, refine = (schema) => schema) {
  return z.preprocess(
    (value) => (isBlank(value) ? null : value),
    refine(z.string().trim().max(max)).nullable().optional(),
  );
}

const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().safe().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

module.exports = {
  objectIdSchema,
  dateSchema,
  optionalText,
  clearableText,
  paginationQuerySchema,
};
