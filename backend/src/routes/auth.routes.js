const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middlewares/authenticate');
const { authRateLimiter } = require('../middlewares/rateLimiters');
const validate = require('../middlewares/validate');
const { registerSchema, loginSchema } = require('../validators/auth.schema');
const controller = require('../controllers/auth.controller');

const router = express.Router();

router.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  asyncHandler(controller.register),
);
router.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  asyncHandler(controller.login),
);
router.use(authenticate);
router.post('/logout', controller.logout);
router.get('/me', asyncHandler(controller.me));

module.exports = router;
