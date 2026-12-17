const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/dashboard.controller');

const router = express.Router();
router.get('/', asyncHandler(controller.summary));

module.exports = router;
