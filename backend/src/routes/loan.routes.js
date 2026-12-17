const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middlewares/validate');
const {
  createLoanSchema,
  updateLoanSchema,
  loanIdSchema,
  listLoansSchema,
} = require('../validators/loan.schema');
const controller = require('../controllers/loan.controller');

const router = express.Router();

router
  .route('/')
  .get(validate(listLoansSchema, 'query'), asyncHandler(controller.list))
  .post(validate(createLoanSchema), asyncHandler(controller.create));
router
  .route('/:id/return')
  .all(validate(loanIdSchema, 'params'))
  .post(asyncHandler(controller.markReturned));
router
  .route('/:id')
  .all(validate(loanIdSchema, 'params'))
  .get(asyncHandler(controller.get))
  .patch(validate(updateLoanSchema), asyncHandler(controller.update))
  .delete(asyncHandler(controller.remove));

module.exports = router;
