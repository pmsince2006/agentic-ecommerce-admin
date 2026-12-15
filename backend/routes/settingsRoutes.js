const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const settingsController = require('../controllers/settingsController');

router.get('/', protect, settingsController.getSettings);
router.put('/', protect, authorize('admin'), settingsController.updateSettings);

module.exports = router;
