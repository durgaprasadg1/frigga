const { z } = require('zod');
const { passwordSchema } = require('./auth.schema');

const updateNameSchema = z
  .object({ name: z.string().trim().min(2).max(80) })
  .strict();

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    newPassword: passwordSchema,
  })
  .strict();

module.exports = { updateNameSchema, changePasswordSchema };
