const express = require('express');
const budgetController = require('../controllers/budgetController');
const authController = require('../controllers/authController');

const router = express.Router();

router.use(authController.protect);

// Alias root GET to current so frontend calling /api/v1/budget works
router.get('/', budgetController.getCurrent);
router.get('/current', budgetController.getCurrent);
router.put('/', budgetController.upsert);

module.exports = router;
