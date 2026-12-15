const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const salesController = require('../controllers/salesController');

router.get('/', protect, salesController.getSales);
router.post('/', protect, authorize('admin', 'inventory_manager'), salesController.createSale);

module.exports = router;
