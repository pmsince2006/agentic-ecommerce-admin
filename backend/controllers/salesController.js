const Sale = require('../models/Sale');
const Product = require('../models/Product');
const salesService = require('../services/salesService');
const inventoryService = require('../services/inventoryService');

exports.getSales = async (req, res, next) => {
  try {
    const report = await salesService.getSalesReport(req.query);
    res.json(report);
  } catch (error) {
    next(error);
  }
};

exports.createSale = async (req, res, next) => {
  try {
    const { productId, sku, size, quantity, saleDate } = req.body;
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ message: 'Quantity must be a positive integer' });
    }

    const product = productId
      ? await Product.findById(productId)
      : await Product.findOne({ sku: String(sku || '').trim().toUpperCase() });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const orderId = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    await inventoryService.updateProductStock({
      productId: product._id,
      size: size || undefined,
      mode: 'decrease',
      quantity: qty,
      reason: `Sale recorded (${orderId})`,
      updatedBy: `${req.user.name} (${req.user.role})`,
    });

    const sale = await Sale.create({
      orderId,
      product: product._id,
      productName: product.name,
      sku: product.sku,
      category: product.category,
      size: size || (product.sizes[0]?.size || 'Standard'),
      quantity: qty,
      unitPrice: product.price,
      totalAmount: Number((product.price * qty).toFixed(2)),
      saleDate: saleDate ? new Date(saleDate) : new Date(),
    });

    res.status(201).json({ sale });
  } catch (error) {
    next(error);
  }
};
