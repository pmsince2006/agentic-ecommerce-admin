const Product = require('../models/Product');
const InventoryHistory = require('../models/InventoryHistory');
const inventoryService = require('../services/inventoryService');

exports.getInventory = async (req, res, next) => {
  try {
    const { search = '', category = '', status = '' } = req.query;
    const query = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ name: regex }, { sku: regex }];
    }
    if (category && category !== 'All') {
      query.category = category;
    }

    let products = await Product.find(query).sort({ stockQuantity: 1, name: 1 }).lean();

    if (status === 'low') {
      products = products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= p.lowStockThreshold);
    } else if (status === 'out') {
      products = products.filter((p) => p.stockQuantity === 0);
    } else if (status === 'in') {
      products = products.filter((p) => p.stockQuantity > p.lowStockThreshold);
    }

    const lowStockProducts = await inventoryService.getLowStockProducts();

    res.json({
      items: products,
      lowStockProducts,
    });
  } catch (error) {
    next(error);
  }
};

exports.getLowStock = async (req, res, next) => {
  try {
    const items = await inventoryService.getLowStockProducts();
    res.json({ items });
  } catch (error) {
    next(error);
  }
};

exports.getInventoryHistory = async (req, res, next) => {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const history = await InventoryHistory.find().sort({ createdAt: -1 }).limit(limit);
    res.json({ history });
  } catch (error) {
    next(error);
  }
};

exports.updateStock = async (req, res, next) => {
  try {
    const { productId, sku, size, mode = 'set', quantity, reason } = req.body;
    const actor = `${req.user.name} (${req.user.role})`;

    const result = await inventoryService.updateProductStock({
      productId,
      sku,
      size,
      mode,
      quantity,
      reason: reason || 'Inventory console update',
      updatedBy: actor,
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
};
