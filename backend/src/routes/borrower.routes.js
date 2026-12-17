const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middlewares/validate');
const {
  createBorrowerSchema,
  updateBorrowerSchema,
  borrowerIdSchema,
  listBorrowersSchema,
} = require('../validators/borrower.schema');
const controller = require('../controllers/borrower.controller');

const router = express.Router();

router
  .route('/')
  .get(validate(listBorrowersSchema, 'query'), asyncHandler(controller.list))
  .post(validate(createBorrowerSchema), asyncHandler(controller.create));
router
  .route('/:id')
  .all(validate(borrowerIdSchema, 'params'))
  .get(asyncHandler(controller.get))
  .patch(validate(updateBorrowerSchema), asyncHandler(controller.update))
  .delete(asyncHandler(controller.remove));

module.exports = router;
