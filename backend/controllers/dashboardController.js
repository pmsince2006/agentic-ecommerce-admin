const Product = require('../models/Product');
const Sale = require('../models/Sale');
const { getLowStockProducts } = require('../services/inventoryService');

exports.getDashboardSummary = async (req, res, next) => {
  try {
    const [products, sales, lowStockProducts] = await Promise.all([
      Product.find().lean(),
      Sale.find().sort({ saleDate: -1 }).lean(),
      getLowStockProducts(),
    ]);

    const totalProducts = products.length;
    const totalStockUnits = products.reduce((sum, p) => sum + Number(p.stockQuantity || 0), 0);
    const totalSales = sales.length;
    const totalRevenue = Number(
      sales.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0).toFixed(2)
    );

    const recentSales = sales.slice(0, 8);

    // Aggregate daily sales for chart
    const dailyMap = new Map();
    for (const s of sales) {
      const dateKey = new Date(s.saleDate).toISOString().split('T')[0];
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, { date: dateKey, revenue: 0, units: 0, orders: 0 });
      }
      const entry = dailyMap.get(dateKey);
      entry.revenue = Number((entry.revenue + Number(s.totalAmount || 0)).toFixed(2));
      entry.units += Number(s.quantity || 0);
      entry.orders += 1;
    }
    const salesChart = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Top-selling products
    const productSalesMap = new Map();
    for (const s of sales) {
      const key = s.sku;
      if (!productSalesMap.has(key)) {
        productSalesMap.set(key, {
          sku: s.sku,
          productName: s.productName,
          category: s.category,
          quantitySold: 0,
          revenue: 0,
        });
      }
      const item = productSalesMap.get(key);
      item.quantitySold += Number(s.quantity || 0);
      item.revenue = Number((item.revenue + Number(s.totalAmount || 0)).toFixed(2));
    }
    const topSellingProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 6);

    // Category stock breakdown
    const categoryMap = new Map();
    for (const p of products) {
      if (!categoryMap.has(p.category)) {
        categoryMap.set(p.category, { category: p.category, products: 0, stock: 0 });
      }
      const c = categoryMap.get(p.category);
      c.products += 1;
      c.stock += Number(p.stockQuantity || 0);
    }

    res.json({
      stats: {
        totalProducts,
        totalStockUnits,
        totalSales,
        totalRevenue,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: products.filter((p) => p.stockQuantity === 0).length,
      },
      lowStockProducts,
      recentSales,
      salesChart,
      topSellingProducts,
      categoryBreakdown: Array.from(categoryMap.values()),
    });
  } catch (error) {
    next(error);
  }
};
