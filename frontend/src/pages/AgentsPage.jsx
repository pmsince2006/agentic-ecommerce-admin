import { useEffect, useState } from 'react';
import { Plus, KeyRound, Copy, Check, ShieldAlert, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

export default function AgentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [permissions, setPermissions] = useState('read');
  const [creating, setCreating] = useState(false);

  const [newApiKey, setNewApiKey] = useState('');
  const [copied, setCopied] = useState(false);

  const loadAgents = async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/agents');
      setAgents(res.data.agents);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load agents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgents();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center max-w-lg mx-auto mt-10">
        <ShieldAlert className="h-10 w-10 text-amber-500 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900">Admin Access Required</h2>
        <p className="text-sm text-slate-500 mt-1">
          Only administrators can register AI agents, generate API keys, and manage agent
          permissions.
        </p>
      </div>
    );
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      const res = await api.post('/agents', { name, permissions });
      setNewApiKey(res.data.apiKey);
      setName('');
      setPermissions('read');
      setCreateOpen(false);
      await loadAgents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create agent');
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (agent) => {
    try {
      await api.patch(`/agents/${agent._id}`, { isActive: !agent.isActive });
      await loadAgents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update agent status');
    }
  };

  const togglePermissions = async (agent) => {
    const nextPerm = agent.permissions === 'write' ? 'read' : 'write';
    try {
      await api.patch(`/agents/${agent._id}`, { permissions: nextPerm });
      await loadAgents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update permissions');
    }
  };

  const deleteAgent = async (agentId) => {
    try {
      await api.delete(`/agents/${agentId}`);
      await loadAgents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete agent');
    }
  };

  const copyKey = () => {
    navigator.clipboard.writeText(newApiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Agent Management</h1>
          <p className="text-sm text-slate-500">
            Issue hashed API keys and control read/write permissions for MCP and JSON agents.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium rounded-lg"
        >
          <Plus className="h-4 w-4" />
          Register Agent
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* One-time API key banner */}
      {newApiKey && (
        <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
              <KeyRound className="h-4 w-4 text-emerald-700" />
              <span>Agent API Key Generated (Shown Once Only)</span>
            </div>
            <button
              type="button"
              onClick={() => setNewApiKey('')}
              className="text-xs text-emerald-700 underline"
            >
              Dismiss
            </button>
          </div>
          <p className="text-xs text-emerald-800">
            Copy this key now. Only a SHA-256 hash is stored in MongoDB, so this value cannot be
            retrieved again.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-white border border-emerald-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 break-all">
              {newApiKey}
            </code>
            <button
              type="button"
              onClick={copyKey}
              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      {/* Agents Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="text-left px-5 py-3">Agent Name</th>
                <th className="text-left px-3 py-3">Key Prefix</th>
                <th className="text-left px-3 py-3">Permissions</th>
                <th className="text-left px-3 py-3">Status</th>
                <th className="text-left px-3 py-3">Created</th>
                <th className="text-right px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Loading registered agents...
                  </td>
                </tr>
              ) : agents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    No AI agents registered yet.
                  </td>
                </tr>
              ) : (
                agents.map((agent) => (
                  <tr key={agent._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-900">{agent.name}</td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-500">
                      {agent.keyPrefix}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => togglePermissions(agent)}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          agent.permissions === 'write'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {agent.permissions === 'write' ? 'Read + Write' : 'Read Only'}
                      </button>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          agent.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {agent.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">
                      {new Date(agent.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleActive(agent)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-100"
                        >
                          {agent.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAgent(agent._id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Agent API Documentation Card */}
      <div className="bg-zinc-950 text-zinc-100 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-white">Agent-Facing JSON API Guide</h2>
        <p className="text-xs text-zinc-400">
          Pass your agent API key in the <code className="text-emerald-400">x-api-key</code>{' '}
          header. Read agents can query GET endpoints; Write agents can also update stock.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
          <div className="bg-zinc-900 rounded-lg p-3 space-y-1">
            <div className="text-emerald-400">Read Endpoints (permissions: read | write)</div>
            <div>GET /api/agent/products</div>
            <div>GET /api/agent/products/:id</div>
            <div>GET /api/agent/inventory</div>
            <div>GET /api/agent/inventory/low-stock</div>
            <div>GET /api/agent/sales</div>
          </div>
          <div className="bg-zinc-900 rounded-lg p-3 space-y-1">
            <div className="text-emerald-400">Write Endpoint (permissions: write)</div>
            <div>POST /api/agent/inventory/update</div>
            <div className="text-zinc-400 pt-1">
              {`Body: { "sku": "SL-RUN-101", "mode": "increase", "quantity": 5 }`}
            </div>
          </div>
        </div>
      </div>

      {/* Create Agent Modal */}
      <Modal
        open={createOpen}
        title="Register New AI Agent"
        onClose={() => setCreateOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Agent Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. WarehouseReplenisherBot"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Permissions</label>
            <select
              value={permissions}
              onChange={(e) => setPermissions(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="read">Read Only (Products, Inventory, Sales)</option>
              <option value="write">Read & Write (Includes Inventory Updates)</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {creating ? 'Generating...' : 'Create & Generate Key'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
