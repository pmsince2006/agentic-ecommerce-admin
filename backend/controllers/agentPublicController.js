const productService = require('../services/productService');
const inventoryService = require('../services/inventoryService');
const salesService = require('../services/salesService');

exports.getProducts = async (req, res, next) => {
  try {
    const result = await productService.listProducts(req.query);
    res.json({
      success: true,
      agent: req.agent.name,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

exports.getProductById = async (req, res, next) => {
  try {
    const product = await productService.findProductByIdOrSku(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({
      success: true,
      agent: req.agent.name,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

exports.getInventory = async (req, res, next) => {
  try {
    const result = await productService.listProducts({
      search: req.query.search || '',
      category: req.query.category || '',
      page: req.query.page || 1,
      limit: req.query.limit || 50,
    });

    const inventory = result.items.map((p) => ({
      id: p._id,
      name: p.name,
      sku: p.sku,
      category: p.category,
      stockQuantity: p.stockQuantity,
      lowStockThreshold: p.lowStockThreshold,
      status:
        p.stockQuantity === 0
          ? 'out_of_stock'
          : p.stockQuantity <= p.lowStockThreshold
            ? 'low_stock'
            : 'in_stock',
      sizes: p.sizes,
    }));

    res.json({
      success: true,
      agent: req.agent.name,
      data: inventory,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

exports.getLowStockInventory = async (req, res, next) => {
  try {
    const items = await inventoryService.getLowStockProducts();
    res.json({
      success: true,
      agent: req.agent.name,
      count: items.length,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

exports.getSales = async (req, res, next) => {
  try {
    const report = await salesService.getSalesReport(req.query);
    res.json({
      success: true,
      agent: req.agent.name,
      summary: report.summary,
      topProducts: report.productSummary.slice(0, 10),
      data: report.sales,
      pagination: report.pagination,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateInventory = async (req, res, next) => {
  try {
    const { productId, sku, size, mode = 'set', quantity, reason } = req.body;
    if (!productId && !sku) {
      return res.status(400).json({
        success: false,
        message: 'Either productId or sku is required',
      });
    }

    const result = await inventoryService.updateProductStock({
      productId,
      sku,
      size,
      mode,
      quantity,
      reason: reason || `Updated by agent ${req.agent.name}`,
      updatedBy: `Agent: ${req.agent.name}`,
    });

    res.json({
      success: true,
      agent: req.agent.name,
      data: {
        product: result.product,
        history: result.history,
      },
    });
  } catch (error) {
    next(error);
  }
};
