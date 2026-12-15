const Sale = require('../models/Sale');

/**
 * Queries sales with optional orderId search and date range, plus aggregated KPIs and product-wise breakdown.
 */
async function getSalesReport({ orderId = '', startDate = '', endDate = '', page = 1, limit = 100 } = {}) {
  const query = {};
  if (orderId && String(orderId).trim()) {
    query.orderId = new RegExp(String(orderId).trim(), 'i');
  }
  if (startDate || endDate) {
    query.saleDate = {};
    if (startDate) query.saleDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.saleDate.$lte = end;
    }
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(500, Math.max(1, Number(limit) || 100));
  const skip = (pageNum - 1) * limitNum;

  const [sales, totalCount, allMatching] = await Promise.all([
    Sale.find(query).sort({ saleDate: -1 }).skip(skip).limit(limitNum),
    Sale.countDocuments(query),
    Sale.find(query).lean(),
  ]);

  let totalRevenue = 0;
  let totalQuantitySold = 0;
  const productMap = new Map();

  for (const sale of allMatching) {
    totalRevenue += Number(sale.totalAmount || 0);
    totalQuantitySold += Number(sale.quantity || 0);

    const key = sale.sku;
    if (!productMap.has(key)) {
      productMap.set(key, {
        sku: sale.sku,
        productName: sale.productName,
        category: sale.category,
        quantitySold: 0,
        revenue: 0,
        ordersCount: 0,
      });
    }
    const agg = productMap.get(key);
    agg.quantitySold += Number(sale.quantity || 0);
    agg.revenue += Number(sale.totalAmount || 0);
    agg.ordersCount += 1;
  }

  const productSummary = Array.from(productMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .map((item) => ({ ...item, revenue: Number(item.revenue.toFixed(2)) }));

  return {
    sales,
    summary: {
      totalOrders: totalCount,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalQuantitySold,
    },
    productSummary,
    pagination: {
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(totalCount / limitNum)),
    },
  };
}

module.exports = { getSalesReport };
