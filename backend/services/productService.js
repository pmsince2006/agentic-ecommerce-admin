const Product = require('../models/Product');
const { PRODUCT_CATEGORIES } = require('../models/Product');

/**
 * Lists products with optional search, category filter, and pagination.
 */
async function listProducts({ search = '', category = '', page = 1, limit = 50 } = {}) {
  const query = {};
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    query.$or = [{ name: regex }, { sku: regex }, { description: regex }];
  }
  if (category && String(category).trim() && category !== 'All') {
    query.category = String(category).trim();
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Product.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Product.countDocuments(query),
  ]);

  return {
    items,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  };
}

/**
 * Finds a single product by MongoDB ID or SKU.
 */
async function findProductByIdOrSku(identifier) {
  if (!identifier) return null;
  const trimmed = String(identifier).trim();
  if (/^[0-9a-fA-F]{24}$/.test(trimmed)) {
    const byId = await Product.findById(trimmed);
    if (byId) return byId;
  }
  return Product.findOne({ sku: trimmed.toUpperCase() });
}

/**
 * Creates a new product after validating category and unique SKU.
 */
async function createProduct(payload) {
  const sku = String(payload.sku || '').trim().toUpperCase();
  if (!sku) {
    const err = new Error('SKU is required');
    err.statusCode = 400;
    throw err;
  }

  const existing = await Product.findOne({ sku });
  if (existing) {
    const err = new Error(`Product with SKU ${sku} already exists`);
    err.statusCode = 409;
    throw err;
  }

  const category = PRODUCT_CATEGORIES.includes(payload.category)
    ? payload.category
    : 'Lifestyle Sneakers';

  const sizes = Array.isArray(payload.sizes)
    ? payload.sizes
        .filter((s) => s && s.size)
        .map((s) => ({ size: String(s.size).trim(), stock: Math.max(0, Number(s.stock) || 0) }))
    : [];

  const stockQuantity =
    sizes.length > 0
      ? sizes.reduce((sum, s) => sum + s.stock, 0)
      : Math.max(0, Number(payload.stockQuantity) || 0);

  const product = await Product.create({
    name: String(payload.name || '').trim(),
    sku,
    category,
    description: String(payload.description || '').trim(),
    price: Number(payload.price),
    imageUrl: String(payload.imageUrl || '').trim(),
    sizes,
    stockQuantity,
    lowStockThreshold:
      payload.lowStockThreshold !== undefined ? Math.max(0, Number(payload.lowStockThreshold)) : 10,
  });

  return product;
}

/**
 * Updates product fields by ID or SKU.
 */
async function updateProduct(identifier, updates) {
  const product = await findProductByIdOrSku(identifier);
  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }

  const allowedFields = ['name', 'sku', 'category', 'description', 'price', 'imageUrl', 'lowStockThreshold'];
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      product[field] = field === 'sku' ? String(updates[field]).trim().toUpperCase() : updates[field];
    }
  }

  if (Array.isArray(updates.sizes)) {
    product.sizes = updates.sizes
      .filter((s) => s && s.size)
      .map((s) => ({ size: String(s.size).trim(), stock: Math.max(0, Number(s.stock) || 0) }));
  } else if (updates.stockQuantity !== undefined && product.sizes.length === 0) {
    product.stockQuantity = Math.max(0, Number(updates.stockQuantity));
  }

  await product.save();
  return product;
}

/**
 * Deletes a product by ID or SKU.
 */
async function deleteProduct(identifier) {
  const product = await findProductByIdOrSku(identifier);
  if (!product) {
    const err = new Error('Product not found');
    err.statusCode = 404;
    throw err;
  }
  await product.deleteOne();
  return product;
}

module.exports = {
  listProducts,
  findProductByIdOrSku,
  createProduct,
  updateProduct,
  deleteProduct,
};
