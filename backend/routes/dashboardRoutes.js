const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

router.get('/summary', protect, dashboardController.getDashboardSummary);

module.exports = router;
