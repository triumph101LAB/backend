const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const authController = require('../controllers/authController');

// Protect all transaction routes
router.use(authController.protect);
router.get('/', transactionController.getAllTransactions);
router.get('/dashboard-stats', transactionController.getDashboardStats);
router.get('/all-time-stats', transactionController.getAllTimeStats);
module.exports = router;