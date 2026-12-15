const express = require('express');
const router = express.Router();
const { agentProtect } = require('../middleware/agentAuth');
const agentPublicController = require('../controllers/agentPublicController');

router.get('/products', agentProtect('read'), agentPublicController.getProducts);
router.get('/products/:id', agentProtect('read'), agentPublicController.getProductById);
router.get('/inventory', agentProtect('read'), agentPublicController.getInventory);
router.get('/inventory/low-stock', agentProtect('read'), agentPublicController.getLowStockInventory);
router.get('/sales', agentProtect('read'), agentPublicController.getSales);
router.post('/inventory/update', agentProtect('write'), agentPublicController.updateInventory);

module.exports = router;
