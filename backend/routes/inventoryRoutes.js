const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const inventoryController = require('../controllers/inventoryController');

router.get('/', protect, inventoryController.getInventory);
router.get('/low-stock', protect, inventoryController.getLowStock);
router.get('/history', protect, inventoryController.getInventoryHistory);
router.post(
  '/update',
  protect,
  authorize('admin', 'inventory_manager'),
  inventoryController.updateStock
);

module.exports = router;
