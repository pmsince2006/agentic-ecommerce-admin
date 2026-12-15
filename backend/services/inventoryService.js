const Product = require('../models/Product');
const InventoryHistory = require('../models/InventoryHistory');

/**
 * Adjusts size-level stocks proportionally/sequentially when a product-wide
 * stock total is set directly without specifying a size.
 */
function syncSizesToTotal(sizes, targetTotal) {
  const updated = sizes.map((s) => ({ size: s.size, stock: Number(s.stock || 0) }));
  const currentTotal = updated.reduce((sum, s) => sum + s.stock, 0);
  let diff = targetTotal - currentTotal;

  if (diff > 0) {
    updated[0].stock += diff;
  } else if (diff < 0) {
    let remainingToRemove = Math.abs(diff);
    for (let i = 0; i < updated.length && remainingToRemove > 0; i += 1) {
      const deduct = Math.min(updated[i].stock, remainingToRemove);
      updated[i].stock -= deduct;
      remainingToRemove -= deduct;
    }
  }
  return updated;
}

/**
 * Shared stock update routine used by Inventory UI, Excel Import, AI Assistant, and Agent API.
 */
async function updateProductStock({
  productId,
  sku,
  size,
  mode = 'set',
  quantity,
  reason = 'Manual stock adjustment',
  updatedBy = 'System',
}) {
  const numericQty = Number(quantity);
  if (!Number.isFinite(numericQty)) {
    const err = new Error('Quantity must be a valid number');
    err.statusCode = 400;
    throw err;
  }

  let product = null;
  if (productId) {
    product = await Product.findById(productId);
  } else if (sku) {
    product = await Product.findOne({ sku: String(sku).trim().toUpperCase() });
  }

  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }

  const previousStock = product.stockQuantity;
  let newTotalStock = previousStock;
  let updatedSizeLabel = '';

  if (size && Array.isArray(product.sizes) && product.sizes.length > 0) {
    const targetSize = product.sizes.find(
      (item) => item.size.toLowerCase() === String(size).trim().toLowerCase()
    );
    if (!targetSize) {
      const err = new Error(`Size "${size}" not found on product ${product.sku}`);
      err.statusCode = 400;
      throw err;
    }

    let nextSizeStock = targetSize.stock;
    if (mode === 'set') nextSizeStock = numericQty;
    else if (mode === 'increase') nextSizeStock += Math.abs(numericQty);
    else if (mode === 'decrease') nextSizeStock -= Math.abs(numericQty);
    else if (mode === 'delta') nextSizeStock += numericQty;
    else {
      const err = new Error('Invalid update mode. Use set, increase, decrease, or delta.');
      err.statusCode = 400;
      throw err;
    }

    if (nextSizeStock < 0) {
      const err = new Error(`Stock for size ${targetSize.size} cannot become negative`);
      err.statusCode = 400;
      throw err;
    }

    targetSize.stock = Math.round(nextSizeStock);
    updatedSizeLabel = targetSize.size;
    newTotalStock = product.sizes.reduce((sum, item) => sum + item.stock, 0);
    product.stockQuantity = newTotalStock;
  } else {
    if (mode === 'set') newTotalStock = numericQty;
    else if (mode === 'increase') newTotalStock = previousStock + Math.abs(numericQty);
    else if (mode === 'decrease') newTotalStock = previousStock - Math.abs(numericQty);
    else if (mode === 'delta') newTotalStock = previousStock + numericQty;
    else {
      const err = new Error('Invalid update mode. Use set, increase, decrease, or delta.');
      err.statusCode = 400;
      throw err;
    }

    if (newTotalStock < 0) {
      const err = new Error(`Stock for ${product.sku} cannot become negative`);
      err.statusCode = 400;
      throw err;
    }

    newTotalStock = Math.round(newTotalStock);
    if (Array.isArray(product.sizes) && product.sizes.length > 0) {
      product.sizes = syncSizesToTotal(product.sizes, newTotalStock);
    }
    product.stockQuantity = newTotalStock;
  }

  await product.save();

  const history = await InventoryHistory.create({
    product: product._id,
    productName: product.name,
    sku: product.sku,
    size: updatedSizeLabel,
    previousStock,
    updatedStock: product.stockQuantity,
    changeAmount: product.stockQuantity - previousStock,
    reason: String(reason || 'Stock adjustment').trim(),
    updatedBy: String(updatedBy || 'System').trim(),
  });

  return { product, history };
}

/**
 * Fetches low-stock and out-of-stock products.
 */
async function getLowStockProducts() {
  return Product.find({
    $expr: { $lte: ['$stockQuantity', '$lowStockThreshold'] },
  }).sort({ stockQuantity: 1, name: 1 });
}

module.exports = {
  updateProductStock,
  getLowStockProducts,
};
