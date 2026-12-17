const express = require('express');
const authenticate = require('../middlewares/authenticate');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use(authenticate);
router.use('/users', userRoutes);
router.use('/borrowers', require('./borrower.routes'));
router.use('/loans', require('./loan.routes'));
router.use('/dashboard', require('./dashboard.routes'));

module.exports = router;
