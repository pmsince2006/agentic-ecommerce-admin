import { useState } from 'react';
import { Upload, Download, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react';
import api, { downloadAuthenticatedFile } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ExcelPage() {
  const { user } = useAuth();
  const canImport = ['admin', 'inventory_manager'].includes(user?.role);

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState('');

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please choose an .xlsx or .csv file first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setError('');
    setUploadResult(null);
    try {
      const res = await api.post('/excel/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Import failed');
    } finally {
      setUploading(false);
    }
  };

  const handleExport = async (type, format) => {
    const key = `${type}-${format}`;
    setDownloading(key);
    setError('');
    try {
      await downloadAuthenticatedFile(
        `/excel/export/${type}?format=${format}`,
        `${type}-export.${format}`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Export download failed');
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Excel & CSV Import / Export</h1>
        <p className="text-sm text-slate-500">
          Bulk-update product stock from spreadsheets or export live inventory and sales records.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Import Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Import Stock Updates</h2>
              <p className="text-xs text-slate-500">
                Supports .xlsx and .csv files with <code>sku</code> and{' '}
                <code>stockQuantity</code> columns.
              </p>
            </div>
          </div>

          {!canImport ? (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600">
              Your role (<strong>{user?.role}</strong>) has read-only access. Only Admin and
              Inventory Manager accounts can import stock updates.
            </div>
          ) : (
            <form onSubmit={handleUpload} className="space-y-4">
              <label className="block border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-emerald-500 transition-colors">
                <FileSpreadsheet className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <div className="text-sm font-medium text-slate-700">
                  {file ? file.name : 'Click to choose inventory.xlsx or .csv'}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Sample file available in sample-data/inventory.xlsx
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <button
                type="submit"
                disabled={uploading || !file}
                className="w-full py-2.5 px-4 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium disabled:opacity-50"
              >
                {uploading ? 'Processing Spreadsheet...' : 'Upload & Process Stock'}
              </button>
            </form>
          )}
        </div>

        {/* Export Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-slate-100 text-slate-800">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Export Data</h2>
              <p className="text-xs text-slate-500">
                Download live MongoDB collections as Excel (.xlsx) or CSV (.csv).
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-lg border border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-slate-900">Product Inventory</div>
                <div className="text-xs text-slate-500">
                  SKUs, prices, stock quantities, thresholds, and size breakdown
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={Boolean(downloading)}
                  onClick={() => handleExport('inventory', 'xlsx')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                >
                  {downloading === 'inventory-xlsx' ? '...' : '.XLSX'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(downloading)}
                  onClick={() => handleExport('inventory', 'csv')}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium"
                >
                  {downloading === 'inventory-csv' ? '...' : '.CSV'}
                </button>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-slate-900">Sales Records</div>
                <div className="text-xs text-slate-500">
                  Order IDs, SKUs, quantities, totals, and sale dates
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={Boolean(downloading)}
                  onClick={() => handleExport('sales', 'xlsx')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                >
                  {downloading === 'sales-xlsx' ? '...' : '.XLSX'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(downloading)}
                  onClick={() => handleExport('sales', 'csv')}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium"
                >
                  {downloading === 'sales-csv' ? '...' : '.CSV'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Results */}
      {uploadResult && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>Import Processing Report</span>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-slate-50">
              <div className="text-xs text-slate-500">Total Rows</div>
              <div className="text-xl font-bold text-slate-900">{uploadResult.totalRows}</div>
            </div>
            <div className="p-4 rounded-lg bg-emerald-50">
              <div className="text-xs text-emerald-700">Successful Updates</div>
              <div className="text-xl font-bold text-emerald-700">{uploadResult.successCount}</div>
            </div>
            <div className="p-4 rounded-lg bg-red-50">
              <div className="text-xs text-red-700">Failed Rows</div>
              <div className="text-xl font-bold text-red-700">{uploadResult.failureCount}</div>
            </div>
          </div>

          {uploadResult.errors?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-red-700 mb-2">Validation Errors</h3>
              <div className="overflow-x-auto border border-red-200 rounded-lg">
                <table className="w-full text-xs">
                  <thead className="bg-red-50 text-red-800">
                    <tr>
                      <th className="text-left px-3 py-2">Row</th>
                      <th className="text-left px-3 py-2">SKU</th>
                      <th className="text-left px-3 py-2">Error Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-red-100">
                    {uploadResult.errors.map((err, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2">{err.row}</td>
                        <td className="px-3 py-2 font-mono">{err.sku || '—'}</td>
                        <td className="px-3 py-2 text-red-700">{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
