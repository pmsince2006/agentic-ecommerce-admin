import { useEffect, useState } from 'react';
import { Search, DollarSign, ShoppingBag, PackageCheck } from 'lucide-react';
import api from '../services/api';

export default function SalesPage() {
  const [report, setReport] = useState({
    sales: [],
    summary: { totalOrders: 0, totalRevenue: 0, totalQuantitySold: 0 },
    productSummary: [],
  });
  const [orderId, setOrderId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSales = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/sales', {
        params: { orderId, startDate, endDate, limit: 200 },
      });
      setReport(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load sales records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, [orderId, startDate, endDate]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sales Management</h1>
        <p className="text-sm text-slate-500">
          Filter orders by Order ID or date range and inspect product-wise revenue.
        </p>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Total Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">
            ${report.summary.totalRevenue.toLocaleString()}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Quantity Sold</span>
            <PackageCheck className="h-4 w-4 text-slate-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {report.summary.totalQuantitySold}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Matching Orders</span>
            <ShoppingBag className="h-4 w-4 text-slate-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {report.summary.totalOrders}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-slate-600 mb-1">Search Order ID</label>
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="e.g. ORD-1005"
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        {(orderId || startDate || endDate) && (
          <button
            type="button"
            onClick={() => {
              setOrderId('');
              setStartDate('');
              setEndDate('');
            }}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            Reset
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Product-wise Sales Summary */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Product-Wise Sales Breakdown</h2>
        </div>
        <div className="overflow-x-auto max-h-72">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase sticky top-0">
              <tr>
                <th className="text-left px-5 py-3">Product</th>
                <th className="text-left px-3 py-3">SKU</th>
                <th className="text-left px-3 py-3">Category</th>
                <th className="text-right px-3 py-3">Orders</th>
                <th className="text-right px-3 py-3">Units Sold</th>
                <th className="text-right px-5 py-3">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.productSummary.map((item) => (
                <tr key={item.sku}>
                  <td className="px-5 py-2.5 font-medium text-slate-900">{item.productName}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{item.sku}</td>
                  <td className="px-3 py-2.5 text-slate-600">{item.category}</td>
                  <td className="px-3 py-2.5 text-right text-slate-600">{item.ordersCount}</td>
                  <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                    {item.quantitySold}
                  </td>
                  <td className="px-5 py-2.5 text-right font-semibold text-emerald-700">
                    ${item.revenue.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Sales Orders */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Sales Records</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="text-left px-5 py-3">Order ID</th>
                <th className="text-left px-3 py-3">Product</th>
                <th className="text-left px-3 py-3">Size</th>
                <th className="text-right px-3 py-3">Qty</th>
                <th className="text-right px-3 py-3">Unit Price</th>
                <th className="text-right px-3 py-3">Total</th>
                <th className="text-right px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    Loading sales...
                  </td>
                </tr>
              ) : report.sales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    No sales records match your filters.
                  </td>
                </tr>
              ) : (
                report.sales.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs text-slate-700">{s.orderId}</td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-slate-900">{s.productName}</div>
                      <div className="text-xs text-slate-400 font-mono">{s.sku}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600">{s.size}</td>
                    <td className="px-3 py-3 text-right text-slate-700">{s.quantity}</td>
                    <td className="px-3 py-3 text-right text-slate-600">
                      ${Number(s.unitPrice).toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-emerald-700">
                      ${Number(s.totalAmount).toFixed(2)}
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-slate-500">
                      {new Date(s.saleDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
