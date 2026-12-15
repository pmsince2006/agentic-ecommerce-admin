import { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Minus, SlidersHorizontal, Search, History } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { StockStatusBadge } from '../components/StatusBadge';

export default function InventoryPage() {
  const { user } = useAuth();
  const canEdit = ['admin', 'inventory_manager'].includes(user?.role);

  const [items, setItems] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustMode, setAdjustMode] = useState('set');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustSize, setAdjustSize] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [invRes, histRes] = await Promise.all([
        api.get('/inventory', { params: { search, status: statusFilter } }),
        api.get('/inventory/history', { params: { limit: 25 } }),
      ]);
      setItems(invRes.data.items);
      setLowStockProducts(invRes.data.lowStockProducts);
      setHistory(histRes.data.history);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, statusFilter]);

  const quickAdjust = async (product, deltaMode) => {
    try {
      await api.post('/inventory/update', {
        productId: product._id,
        mode: deltaMode,
        quantity: 1,
        reason: `Quick ${deltaMode} by 1 unit`,
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Stock update failed');
    }
  };

  const openAdjustModal = (product) => {
    setAdjustTarget(product);
    setAdjustMode('set');
    setAdjustQty(String(product.stockQuantity));
    setAdjustSize('');
    setAdjustReason('Stock count adjustment');
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setAdjusting(true);
    setError('');
    try {
      await api.post('/inventory/update', {
        productId: adjustTarget._id,
        size: adjustSize || undefined,
        mode: adjustMode,
        quantity: Number(adjustQty),
        reason: adjustReason || 'Manual inventory update',
      });
      setAdjustTarget(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update stock');
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Inventory Management</h1>
        <p className="text-sm text-slate-500">
          Monitor product-wise and size-wise stock levels, low-stock alerts, and audit history.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Dedicated Low-Stock Alert Section */}
      <div className="bg-white rounded-xl border border-amber-200 overflow-hidden">
        <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>Low-Stock & Out-of-Stock Alerts ({lowStockProducts.length})</span>
          </div>
        </div>
        {lowStockProducts.length === 0 ? (
          <div className="p-4 text-sm text-slate-500">No low-stock alerts right now.</div>
        ) : (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {lowStockProducts.map((p) => (
              <div
                key={p._id}
                className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-medium text-sm text-slate-900 truncate">{p.name}</div>
                  <div className="text-xs text-slate-500 font-mono">
                    {p.sku} · Stock: {p.stockQuantity} / Min {p.lowStockThreshold}
                  </div>
                </div>
                <StockStatusBadge stock={p.stockQuantity} threshold={p.lowStockThreshold} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU or product name..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Stock Statuses</option>
          <option value="in">In Stock</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="text-left px-5 py-3">Product</th>
                <th className="text-left px-3 py-3">SKU</th>
                <th className="text-left px-3 py-3">Size Breakdown</th>
                <th className="text-right px-3 py-3">Total Stock</th>
                <th className="text-center px-3 py-3">Status</th>
                {canEdit && <th className="text-right px-5 py-3">Adjust</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Loading inventory...
                  </td>
                </tr>
              ) : (
                items.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-900">{p.name}</td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(p.sizes || []).map((s) => (
                          <span
                            key={s.size}
                            className={`px-2 py-0.5 rounded text-xs font-medium ${
                              s.stock === 0
                                ? 'bg-red-50 text-red-700'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {s.size}: {s.stock}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900">
                      {p.stockQuantity}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StockStatusBadge stock={p.stockQuantity} threshold={p.lowStockThreshold} />
                    </td>
                    {canEdit && (
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={p.stockQuantity <= 0}
                            onClick={() => quickAdjust(p, 'decrease')}
                            title="Decrease by 1"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => quickAdjust(p, 'increase')}
                            title="Increase by 1"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openAdjustModal(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 ml-1"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            Update
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inventory History */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <History className="h-4 w-4 text-slate-600" />
          <h2 className="text-base font-semibold text-slate-900">Inventory Audit History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="text-left px-5 py-3">Product</th>
                <th className="text-left px-3 py-3">Size</th>
                <th className="text-right px-3 py-3">Prev</th>
                <th className="text-right px-3 py-3">Updated</th>
                <th className="text-right px-3 py-3">Change</th>
                <th className="text-left px-3 py-3">Reason</th>
                <th className="text-left px-3 py-3">Updated By</th>
                <th className="text-right px-5 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((h) => (
                <tr key={h._id}>
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{h.productName}</div>
                    <div className="text-xs font-mono text-slate-400">{h.sku}</div>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{h.size || 'All'}</td>
                  <td className="px-3 py-3 text-right text-slate-600">{h.previousStock}</td>
                  <td className="px-3 py-3 text-right font-semibold text-slate-900">
                    {h.updatedStock}
                  </td>
                  <td
                    className={`px-3 py-3 text-right font-semibold ${
                      h.changeAmount >= 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {h.changeAmount >= 0 ? `+${h.changeAmount}` : h.changeAmount}
                  </td>
                  <td className="px-3 py-3 text-slate-600">{h.reason}</td>
                  <td className="px-3 py-3 text-slate-600">{h.updatedBy}</td>
                  <td className="px-5 py-3 text-right text-xs text-slate-500">
                    {new Date(h.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(adjustTarget)}
        title={`Update Stock: ${adjustTarget?.name || ''}`}
        onClose={() => setAdjustTarget(null)}
        maxWidth="max-w-md"
      >
        {adjustTarget && (
          <form onSubmit={handleAdjustSubmit} className="space-y-4">
            {adjustTarget.sizes?.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Size (optional)
                </label>
                <select
                  value={adjustSize}
                  onChange={(e) => setAdjustSize(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">All / Product Total ({adjustTarget.stockQuantity})</option>
                  {adjustTarget.sizes.map((s) => (
                    <option key={s.size} value={s.size}>
                      {s.size} (Current: {s.stock})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
                <select
                  value={adjustMode}
                  onChange={(e) => setAdjustMode(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="set">Set Exact Stock</option>
                  <option value="increase">Increase (+)</option>
                  <option value="decrease">Decrease (-)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
              <input
                type="text"
                required
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="px-4 py-2 text-sm rounded-lg border border-slate-200 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={adjusting}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {adjusting ? 'Updating...' : 'Save Stock Update'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
