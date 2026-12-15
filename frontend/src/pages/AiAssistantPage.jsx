import { useEffect, useState } from 'react';
import { Send, Bot, User as UserIcon, AlertTriangle, Download, Check, X } from 'lucide-react';
import api, { downloadAuthenticatedFile } from '../services/api';

const EXAMPLE_PROMPTS = [
  'Show me all low-stock products',
  'Search running shoes',
  'What are our top 5 selling products?',
  'Give me a sales summary',
  'Update stock of SL-RUN-101 to 55 units',
  'Export inventory to Excel',
];

export default function AiAssistantPage() {
  const [aiStatus, setAiStatus] = useState({ configured: true, checked: false, model: '' });
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am your Gemini-powered inventory & catalog assistant. Ask me to search products, check or update stock, summarize sales, or trigger Excel exports.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api
      .get('/ai/status')
      .then((res) => setAiStatus({ ...res.data, checked: true }))
      .catch(() => setAiStatus({ configured: false, checked: true, model: '' }));
  }, []);

  const sendPrompt = async (textToSend) => {
    const prompt = String(textToSend || input).trim();
    if (!prompt || sending) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: prompt };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await api.post('/ai/chat', {
        prompt,
        history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
      });
      const data = res.data;

      if (data.configured === false) {
        setAiStatus((prev) => ({ ...prev, configured: false }));
      }

      const botMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'Done.',
        operation: data.interpretedIntent?.operation || data.operation,
        data: data.data,
        requiresConfirmation: data.requiresConfirmation,
        pendingAction: data.pendingAction,
        download: data.download,
        resolved: false,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: err.response?.data?.message || 'Failed to process AI request.',
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmAction = async (msgId, pendingAction) => {
    setSending(true);
    try {
      const res = await api.post('/ai/chat', {
        confirm: true,
        pendingAction,
      });
      setMessages((prev) =>
        prev
          .map((m) => (m.id === msgId ? { ...m, resolved: true } : m))
          .concat({
            id: `a-conf-${Date.now()}`,
            role: 'assistant',
            content: res.data.reply,
            data: res.data.data,
          })
      );
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: err.response?.data?.message || 'Action failed.',
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleCancelAction = (msgId) => {
    setMessages((prev) =>
      prev
        .map((m) => (m.id === msgId ? { ...m, resolved: true } : m))
        .concat({
          id: `a-cancel-${Date.now()}`,
          role: 'assistant',
          content: 'Cancelled the destructive operation. No changes were made.',
        })
    );
  };

  const renderStructuredData = (msg) => {
    if (!msg.data) return null;
    if (Array.isArray(msg.data) && msg.data.length > 0) {
      return (
        <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="text-left px-3 py-2">SKU</th>
                <th className="text-left px-3 py-2">Product</th>
                {msg.data[0].stockQuantity !== undefined ? (
                  <th className="text-right px-3 py-2">Stock</th>
                ) : (
                  <th className="text-right px-3 py-2">Units Sold</th>
                )}
                {msg.data[0].price !== undefined ? (
                  <th className="text-right px-3 py-2">Price</th>
                ) : (
                  <th className="text-right px-3 py-2">Revenue</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {msg.data.slice(0, 8).map((row, idx) => (
                <tr key={row._id || row.sku || idx}>
                  <td className="px-3 py-2 font-mono text-slate-600">{row.sku}</td>
                  <td className="px-3 py-2 font-medium text-slate-900">
                    {row.name || row.productName}
                  </td>
                  {row.stockQuantity !== undefined ? (
                    <td className="px-3 py-2 text-right font-semibold">{row.stockQuantity}</td>
                  ) : (
                    <td className="px-3 py-2 text-right font-semibold">{row.quantitySold}</td>
                  )}
                  {row.price !== undefined ? (
                    <td className="px-3 py-2 text-right">${Number(row.price).toFixed(2)}</td>
                  ) : (
                    <td className="px-3 py-2 text-right text-emerald-700 font-semibold">
                      ${Number(row.revenue || 0).toFixed(2)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4 h-[calc(100vh-8rem)] flex flex-col">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Prompt Assistant</h1>
        <p className="text-sm text-slate-500">
          Natural-language catalog, inventory, sales, and export actions powered by Google Gemini.
        </p>
      </div>

      {aiStatus.checked && !aiStatus.configured && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Gemini API Key Not Configured</div>
            <p className="text-amber-800 mt-0.5">
              Set <code className="bg-amber-100 px-1.5 py-0.5 rounded">GEMINI_API_KEY</code> in{' '}
              <code className="bg-amber-100 px-1.5 py-0.5 rounded">backend/.env</code> and restart
              the backend server to enable AI natural-language parsing.
            </p>
          </div>
        </div>
      )}

      {/* Example Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {EXAMPLE_PROMPTS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => sendPrompt(example)}
            className="text-xs px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-emerald-500 hover:text-emerald-700 transition-colors"
          >
            {example}
          </button>
        ))}
      </div>

      {/* Chat Area */}
      <div className="flex-1 bg-white rounded-xl border border-slate-200 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="h-8 w-8 rounded-lg bg-zinc-950 text-emerald-400 flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-xl px-4 py-3 text-sm ${
                  msg.role === 'user'
                    ? 'bg-zinc-950 text-white'
                    : msg.isError
                      ? 'bg-red-50 border border-red-200 text-red-800'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {msg.operation && (
                  <div className="text-[11px] font-mono text-emerald-700 mb-1">
                    Operation: {msg.operation}
                  </div>
                )}
                <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>

                {renderStructuredData(msg)}

                {msg.requiresConfirmation && !msg.resolved && msg.pendingAction && (
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => handleConfirmAction(msg.id, msg.pendingAction)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => handleCancelAction(msg.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  </div>
                )}

                {msg.download && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        downloadAuthenticatedFile(msg.download.endpoint, msg.download.filename)
                      }
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download {msg.download.filename}
                    </button>
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <UserIcon className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="text-xs text-slate-400 italic">Thinking with Gemini & executing...</div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt();
          }}
          className="p-3 border-t border-slate-200 bg-slate-50 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about products, stock updates, sales reports, or exports..."
            className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
