const XLSX = require('xlsx');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const { updateProductStock } = require('./inventoryService');

/**
 * Parses an uploaded .xlsx or .csv buffer, validates SKU and stock quantity columns,
 * updates matching MongoDB products, and returns detailed success/error counts.
 */
async function processInventoryImport(fileBuffer, updatedBy = 'Excel Import') {
  const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    const err = new Error('Uploaded file contains no worksheets');
    err.statusCode = 400;
    throw err;
  }

  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], { defval: '' });
  if (!Array.isArray(rows) || rows.length === 0) {
    const err = new Error('Uploaded file contains no data rows');
    err.statusCode = 400;
    throw err;
  }

  let successCount = 0;
  let failureCount = 0;
  const errors = [];
  const updatedProducts = [];

  for (let idx = 0; idx < rows.length; idx += 1) {
    const row = rows[idx];
    const rowNumber = idx + 2; // 1-indexed header + row offset

    const rawSku = row.sku ?? row.SKU ?? row.Sku ?? '';
    const rawQty =
      row.stockQuantity ??
      row.StockQuantity ??
      row.stock ??
      row.Stock ??
      row.quantity ??
      row.Quantity ??
      '';
    const reason = String(row.reason ?? row.Reason ?? 'Bulk Excel/CSV stock import').trim();

    const sku = String(rawSku).trim().toUpperCase();
    if (!sku) {
      failureCount += 1;
      errors.push({ row: rowNumber, sku: '', message: 'Missing SKU value' });
      continue;
    }

    if (rawQty === '' || rawQty === null || rawQty === undefined) {
      failureCount += 1;
      errors.push({ row: rowNumber, sku, message: 'Missing stockQuantity value' });
      continue;
    }

    const parsedQty = Number(rawQty);
    if (!Number.isFinite(parsedQty) || parsedQty < 0 || !Number.isInteger(parsedQty)) {
      failureCount += 1;
      errors.push({
        row: rowNumber,
        sku,
        message: `Invalid stock quantity "${rawQty}". Must be a non-negative integer.`,
      });
      continue;
    }

    try {
      const { product } = await updateProductStock({
        sku,
        mode: 'set',
        quantity: parsedQty,
        reason,
        updatedBy,
      });
      successCount += 1;
      updatedProducts.push({
        sku: product.sku,
        name: product.name,
        stockQuantity: product.stockQuantity,
      });
    } catch (err) {
      failureCount += 1;
      errors.push({
        row: rowNumber,
        sku,
        message: err.message || 'Failed to update product stock',
      });
    }
  }

  return {
    totalRows: rows.length,
    successCount,
    failureCount,
    errors,
    updatedProducts,
  };
}

/**
 * Generates an Excel (.xlsx) or CSV buffer for all products in inventory.
 */
async function buildInventoryExportBuffer(format = 'xlsx') {
  const products = await Product.find().sort({ category: 1, name: 1 }).lean();
  const data = products.map((p) => ({
    SKU: p.sku,
    Name: p.name,
    Category: p.category,
    Price: p.price,
    StockQuantity: p.stockQuantity,
    LowStockThreshold: p.lowStockThreshold,
    Status:
      p.stockQuantity === 0
        ? 'Out of Stock'
        : p.stockQuantity <= p.lowStockThreshold
          ? 'Low Stock'
          : 'In Stock',
    Sizes: (p.sizes || []).map((s) => `${s.size}:${s.stock}`).join('; '),
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    return {
      buffer: Buffer.from(csv, 'utf-8'),
      contentType: 'text/csv',
      filename: 'inventory-export.csv',
    };
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventory');
  return {
    buffer: XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }),
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename: 'inventory-export.xlsx',
  };
}

/**
 * Generates an Excel (.xlsx) or CSV buffer for all sales records.
 */
async function buildSalesExportBuffer(format = 'xlsx') {
  const sales = await Sale.find().sort({ saleDate: -1 }).lean();
  const data = sales.map((s) => ({
    OrderID: s.orderId,
    SKU: s.sku,
    ProductName: s.productName,
    Category: s.category,
    Size: s.size,
    Quantity: s.quantity,
    UnitPrice: s.unitPrice,
    TotalAmount: s.totalAmount,
    SaleDate: new Date(s.saleDate).toISOString().split('T')[0],
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    return {
      buffer: Buffer.from(csv, 'utf-8'),
      contentType: 'text/csv',
      filename: 'sales-export.csv',
    };
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sales');
  return {
    buffer: XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }),
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename: 'sales-export.xlsx',
  };
}

module.exports = {
  processInventoryImport,
  buildInventoryExportBuffer,
  buildSalesExportBuffer,
};
