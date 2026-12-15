import { useEffect, useState } from 'react';
import {
  Package,
  Boxes,
  ShoppingBag,
  DollarSign,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import api from '../services/api';
import { StockStatusBadge } from '../components/StatusBadge';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSummary = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/summary');
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  if (loading) {
    return <div className="text-sm text-slate-500 py-12 text-center">Loading dashboard data...</div>;
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  const { stats, lowStockProducts, recentSales, salesChart, topSellingProducts } = data;

  const kpis = [
    {
      label: 'Total Products',
      value: stats.totalProducts,
      sub: `${stats.lowStockCount} low/out of stock`,
      icon: Package,
      accent: 'text-slate-900 bg-slate-100',
    },
    {
      label: 'Total Stock Units',
      value: stats.totalStockUnits.toLocaleString(),
      sub: 'Across all sizes & SKUs',
      icon: Boxes,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Total Sales Orders',
      value: stats.totalSales,
      sub: 'Completed MongoDB records',
      icon: ShoppingBag,
      accent: 'text-slate-900 bg-slate-100',
    },
    {
      label: 'Total Revenue',
      value: `$${stats.totalRevenue.toLocaleString()}`,
      sub: 'Gross catalog sales',
      icon: DollarSign,
      accent: 'text-emerald-700 bg-emerald-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
          <p className="text-sm text-slate-500">
            Live catalog, inventory, and sales metrics from MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchSummary}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{kpi.label}</span>
                <div className={`p-2 rounded-lg ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">{kpi.value}</div>
              <div className="mt-1 text-xs text-slate-500">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Daily Sales Revenue</h2>
          <p className="text-xs text-slate-500 mb-4">Revenue trend across recorded order dates</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesChart}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip formatter={(val) => [`$${val}`, 'Revenue']} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#revGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Top-Selling Products</h2>
          <p className="text-xs text-slate-500 mb-4">Units sold per SKU</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSellingProducts} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis
                  dataKey="sku"
                  type="category"
                  width={90}
                  tick={{ fontSize: 11 }}
                  stroke="#64748b"
                />
                <Tooltip />
                <Bar dataKey="quantitySold" name="Units Sold" fill="#18181b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low Stock & Recent Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-semibold text-slate-900">Low-Stock Products</h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {lowStockProducts.length} item(s)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-5 py-3">Product</th>
                  <th className="text-left px-3 py-3">SKU</th>
                  <th className="text-right px-3 py-3">Stock</th>
                  <th className="text-right px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStockProducts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-6 text-center text-slate-500">
                      All products are well stocked.
                    </td>
                  </tr>
                ) : (
                  lowStockProducts.slice(0, 6).map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-900">{item.name}</td>
                      <td className="px-3 py-3 text-slate-500 font-mono text-xs">{item.sku}</td>
                      <td className="px-3 py-3 text-right font-semibold text-slate-900">
                        {item.stockQuantity}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StockStatusBadge
                          stock={item.stockQuantity}
                          threshold={item.lowStockThreshold}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Sales</h2>
            <span className="text-xs text-slate-500">Latest orders</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-5 py-3">Order ID</th>
                  <th className="text-left px-3 py-3">Product</th>
                  <th className="text-right px-3 py-3">Qty</th>
                  <th className="text-right px-5 py-3">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSales.map((sale) => (
                  <tr key={sale._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs text-slate-600">{sale.orderId}</td>
                    <td className="px-3 py-3 text-slate-900 font-medium">{sale.productName}</td>
                    <td className="px-3 py-3 text-right text-slate-600">{sale.quantity}</td>
                    <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                      ${sale.totalAmount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
