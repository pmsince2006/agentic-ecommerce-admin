const express = require('express');
const multer = require('multer');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const excelController = require('../controllers/excelController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(xlsx|xls|csv)$/i.test(file.originalname);
    if (!allowed) {
      return cb(new Error('Only .xlsx, .xls, or .csv files are supported'));
    }
    cb(null, true);
  },
});

router.post(
  '/import',
  protect,
  authorize('admin', 'inventory_manager'),
  upload.single('file'),
  excelController.importInventory
);
router.get('/export/inventory', protect, excelController.exportInventory);
router.get('/export/sales', protect, excelController.exportSales);

module.exports = router;
