const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middlewares/validate');
const {
  updateNameSchema,
  changePasswordSchema,
} = require('../validators/user.schema');
const controller = require('../controllers/user.controller');

const router = express.Router();

router.patch(
  '/me',
  validate(updateNameSchema),
  asyncHandler(controller.updateName),
);
router.patch(
  '/me/password',
  validate(changePasswordSchema),
  asyncHandler(controller.changePassword),
);

module.exports = router;
