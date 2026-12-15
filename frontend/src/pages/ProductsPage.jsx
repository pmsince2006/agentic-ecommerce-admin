import { useEffect, useState } from 'react';
import { Plus, Search, Eye, Pencil, Trash2, Package } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { StockStatusBadge } from '../components/StatusBadge';

const CATEGORIES = [
  'All',
  'Running Shoes',
  'Basketball Shoes',
  'Lifestyle Sneakers',
  'Apparel',
  'Accessories',
];

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: 'Running Shoes',
  description: '',
  price: '',
  imageUrl: '',
  stockQuantity: '0',
  lowStockThreshold: '10',
  sizesText: 'US 8:5, US 9:8, US 10:8, US 11:5',
};

function parseSizesText(text) {
  if (!text || !text.trim()) return [];
  return text
    .split(',')
    .map((part) => {
      const [size, stock] = part.split(':').map((s) => s.trim());
      if (!size) return null;
      return { size, stock: Math.max(0, Number(stock) || 0) };
    })
    .filter(Boolean);
}

function formatSizesText(sizes = []) {
  return sizes.map((s) => `${s.size}:${s.stock}`).join(', ');
}

export default function ProductsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [viewProduct, setViewProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products', { params: { search, category, limit: 100 } });
      setProducts(res.data.items);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [search, category]);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      description: product.description || '',
      price: String(product.price),
      imageUrl: product.imageUrl || '',
      stockQuantity: String(product.stockQuantity),
      lowStockThreshold: String(product.lowStockThreshold ?? 10),
      sizesText: formatSizesText(product.sizes),
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.name.trim() || !form.sku.trim()) {
      setFormError('Product name and SKU are required.');
      return;
    }
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Price must be a valid non-negative number.');
      return;
    }

    const sizes = parseSizesText(form.sizesText);
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim().toUpperCase(),
      category: form.category,
      description: form.description.trim(),
      price,
      imageUrl: form.imageUrl.trim(),
      lowStockThreshold: Math.max(0, Number(form.lowStockThreshold) || 10),
      sizes,
      stockQuantity:
        sizes.length > 0
          ? sizes.reduce((sum, s) => sum + s.stock, 0)
          : Math.max(0, Number(form.stockQuantity) || 0),
    };

    setSaving(true);
    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      setFormOpen(false);
      await fetchProducts();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      setDeleteTarget(null);
      await fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products Catalog</h1>
          <p className="text-sm text-slate-500">
            Manage Nike-inspired demonstration products, pricing, and variants.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium rounded-lg"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        )}
      </div>

      {/* Search & Category Filter */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or SKU..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="text-left px-5 py-3">Product</th>
                <th className="text-left px-3 py-3">SKU</th>
                <th className="text-left px-3 py-3">Category</th>
                <th className="text-right px-3 py-3">Price</th>
                <th className="text-right px-3 py-3">Stock</th>
                <th className="text-center px-3 py-3">Status</th>
                <th className="text-right px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-10 w-10 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                            <Package className="h-5 w-5" />
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-slate-900">{product.name}</div>
                          <div className="text-xs text-slate-500">
                            {product.sizes?.length || 0} size variant(s)
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-600">{product.sku}</td>
                    <td className="px-3 py-3 text-slate-600">{product.category}</td>
                    <td className="px-3 py-3 text-right font-medium text-slate-900">
                      ${Number(product.price).toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900">
                      {product.stockQuantity}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StockStatusBadge
                        stock={product.stockQuantity}
                        threshold={product.lowStockThreshold}
                      />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewProduct(product)}
                          title="View Details"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              title="Edit Product"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(product)}
                              title="Delete Product"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        title={editingProduct ? `Edit ${editingProduct.name}` : 'Add New Product'}
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">SKU *</label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="SL-RUN-999"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Price (USD) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Low-Stock Threshold
              </label>
              <input
                type="number"
                min="0"
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Sizes & Stock (comma-separated Size:Qty, optional)
            </label>
            <input
              type="text"
              value={form.sizesText}
              onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
              placeholder="US 8:5, US 9:10, US 10:10"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          {!form.sizesText.trim() && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Stock Quantity (used when no sizes listed)
              </label>
              <input
                type="number"
                min="0"
                value={form.stockQuantity}
                onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Image URL</label>
            <input
              type="url"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Product Detail Modal */}
      <Modal
        open={Boolean(viewProduct)}
        title={viewProduct?.name || 'Product Details'}
        onClose={() => setViewProduct(null)}
      >
        {viewProduct && (
          <div className="space-y-4 text-sm">
            {viewProduct.imageUrl && (
              <img
                src={viewProduct.imageUrl}
                alt={viewProduct.name}
                className="w-full h-48 object-cover rounded-lg border border-slate-200"
              />
            )}
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-lg">
              <div>
                <div className="text-xs text-slate-500">SKU</div>
                <div className="font-mono font-medium">{viewProduct.sku}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Category</div>
                <div className="font-medium">{viewProduct.category}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Price</div>
                <div className="font-semibold text-emerald-700">
                  ${Number(viewProduct.price).toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Total Stock</div>
                <div className="font-semibold">
                  {viewProduct.stockQuantity} (Threshold: {viewProduct.lowStockThreshold})
                </div>
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500 mb-1">Description</div>
              <p className="text-slate-700">{viewProduct.description || 'No description provided.'}</p>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500 mb-2">Available Sizes & Stock</div>
              <div className="flex flex-wrap gap-2">
                {(viewProduct.sizes || []).map((s) => (
                  <span
                    key={s.size}
                    className="px-3 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-medium"
                  >
                    {s.size}: <strong>{s.stock}</strong>
                  </span>
                ))}
              </div>
            </div>
            <div className="text-xs text-slate-400">
              Created: {new Date(viewProduct.createdAt).toLocaleString()}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <Modal
        open={Boolean(deleteTarget)}
        title="Confirm Product Deletion"
        onClose={() => setDeleteTarget(null)}
        maxWidth="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <strong>{deleteTarget.name}</strong> (SKU:{' '}
              <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">{deleteTarget.sku}</code>
              )? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Product'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
