const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const agentController = require('../controllers/agentController');

router.use(protect, authorize('admin'));

router.get('/', agentController.listAgents);
router.post('/', agentController.createAgent);
router.patch('/:id', agentController.updateAgent);
router.delete('/:id', agentController.deleteAgent);

module.exports = router;
