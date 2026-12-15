const { GoogleGenAI } = require('@google/genai');
const productService = require('./productService');
const inventoryService = require('./inventoryService');
const salesService = require('./salesService');
const { PRODUCT_CATEGORIES } = require('../models/Product');

const ALLOWED_OPERATIONS = new Set([
  'add_product',
  'search_products',
  'update_product',
  'delete_product',
  'check_stock',
  'update_stock',
  'find_low_stock',
  'sales_summary',
  'top_selling_products',
  'sales_report',
  'export_inventory',
  'export_sales',
  'help',
]);

const SYSTEM_INSTRUCTIONS = `You are an intent-classification parser for an e-commerce admin and inventory management system (Nike-inspired athletic catalog).
Available product categories: ${PRODUCT_CATEGORIES.join(', ')}.

Map the user's request to ONE predefined operation and return ONLY valid JSON with this exact shape:
{
  "operation": "<one of the allowed operations>",
  "params": { ... },
  "explanation": "<short 1-sentence summary of the interpreted intent>"
}

Allowed operations and their expected params:
1. "add_product": { "name": string, "sku": string, "category": string, "price": number, "stockQuantity": number, "description": string, "lowStockThreshold": number }
2. "search_products": { "search": string, "category": string }
3. "update_product": { "identifier": string (SKU or product name/ID), "name": string, "price": number, "category": string, "description": string, "lowStockThreshold": number }
4. "delete_product": { "identifier": string (SKU or product name/ID) }
5. "check_stock": { "identifier": string (optional SKU or product name), "search": string }
6. "update_stock": { "identifier": string (SKU or product name/ID), "mode": "set" | "increase" | "decrease", "quantity": number, "size": string (optional), "reason": string }
7. "find_low_stock": {}
8. "sales_summary": { "startDate": string (YYYY-MM-DD optional), "endDate": string (YYYY-MM-DD optional) }
9. "top_selling_products": { "limit": number (default 5) }
10. "sales_report": { "startDate": string (optional), "endDate": string (optional), "orderId": string (optional) }
11. "export_inventory": { "format": "xlsx" | "csv" }
12. "export_sales": { "format": "xlsx" | "csv" }
13. "help": { "reason": string }

Rules:
- NEVER output SQL, MongoDB queries, or JavaScript code.
- If the user wants to add/increase/restock units, use "update_stock" with mode "increase".
- If the user wants to subtract/reduce units, use "update_stock" with mode "decrease".
- If the user wants to set exact stock, use "update_stock" with mode "set".
- If the user's request does not match any operation, return operation "help".`;

function isGeminiConfigured() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(key && !key.startsWith('replace_with_'));
}

function parseGeminiJson(rawText) {
  if (!rawText) throw new Error('Empty response from Gemini');
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Resolves a product by ID, exact SKU, or partial name match for natural-language prompts.
 */
async function resolveProductIdentifier(identifier) {
  if (!identifier) return null;
  const direct = await productService.findProductByIdOrSku(identifier);
  if (direct) return direct;
  const { items } = await productService.listProducts({ search: identifier, limit: 1 });
  return items[0] || null;
}

/**
 * Executes a validated predefined operation with strict RBAC checks.
 */
async function executeOperation({ operation, params = {}, user, confirm = false }) {
  if (!ALLOWED_OPERATIONS.has(operation)) {
    return {
      ok: false,
      reply: `Unsupported operation "${operation}". Please ask about products, inventory, sales, or Excel exports.`,
    };
  }

  const role = user.role;
  const actorLabel = `AI Assistant (${user.name})`;

  switch (operation) {
    case 'add_product': {
      if (role !== 'admin') {
        return { ok: false, reply: 'Permission denied: only Admin users can add new products.' };
      }
      if (!params.name || !params.sku || params.price === undefined) {
        return {
          ok: false,
          reply:
            'To add a product, please include a name, SKU, and price (for example: "Add product Air Sprint Pro, SKU NK-ASP-099, category Running Shoes, price 145, stock 25").',
        };
      }
      const created = await productService.createProduct({
        name: params.name,
        sku: params.sku,
        category: params.category || 'Lifestyle Sneakers',
        price: Number(params.price),
        stockQuantity: Number(params.stockQuantity ?? 0),
        description: params.description || 'Added via AI Assistant',
        lowStockThreshold: Number(params.lowStockThreshold ?? 10),
      });
      return {
        ok: true,
        operation,
        data: created,
        reply: `Created product **${created.name}** (SKU: \`${created.sku}\`, Price: $${created.price}, Stock: ${created.stockQuantity}).`,
      };
    }

    case 'search_products': {
      const result = await productService.listProducts({
        search: params.search || '',
        category: params.category || '',
        limit: 15,
      });
      return {
        ok: true,
        operation,
        data: result.items,
        reply:
          result.items.length > 0
            ? `Found ${result.pagination.total} matching product(s). Showing top ${result.items.length}.`
            : 'No products matched your search criteria.',
      };
    }

    case 'update_product': {
      if (role !== 'admin') {
        return { ok: false, reply: 'Permission denied: only Admin users can edit product details.' };
      }
      const target = await resolveProductIdentifier(params.identifier || params.sku || params.name);
      if (!target) {
        return { ok: false, reply: 'Could not find the product to update. Please specify its SKU or exact name.' };
      }
      const updates = {};
      if (params.name !== undefined) updates.name = params.name;
      if (params.price !== undefined) updates.price = Number(params.price);
      if (params.category !== undefined && PRODUCT_CATEGORIES.includes(params.category)) {
        updates.category = params.category;
      }
      if (params.description !== undefined) updates.description = params.description;
      if (params.lowStockThreshold !== undefined) {
        updates.lowStockThreshold = Number(params.lowStockThreshold);
      }
      const updated = await productService.updateProduct(target._id, updates);
      return {
        ok: true,
        operation,
        data: updated,
        reply: `Updated **${updated.name}** (\`${updated.sku}\`) — Price: $${updated.price}, Category: ${updated.category}.`,
      };
    }

    case 'delete_product': {
      if (role !== 'admin') {
        return { ok: false, reply: 'Permission denied: only Admin users can delete products.' };
      }
      const target = await resolveProductIdentifier(params.identifier || params.sku || params.name);
      if (!target) {
        return { ok: false, reply: 'Could not find the product to delete. Please provide a valid SKU or name.' };
      }
      if (!confirm) {
        return {
          ok: true,
          operation,
          requiresConfirmation: true,
          pendingAction: {
            operation: 'delete_product',
            params: { identifier: target.sku },
            summary: `Delete product "${target.name}" (SKU: ${target.sku})`,
          },
          reply: `Confirmation required: Are you sure you want to permanently delete **${target.name}** (SKU: \`${target.sku}\`)? Click **Confirm Delete** below to proceed.`,
        };
      }
      await productService.deleteProduct(target._id);
      return {
        ok: true,
        operation,
        data: { deletedSku: target.sku, deletedName: target.name },
        reply: `Deleted product **${target.name}** (SKU: \`${target.sku}\`) from MongoDB.`,
      };
    }

    case 'check_stock': {
      const searchTerm = params.identifier || params.search || '';
      if (searchTerm) {
        const product = await resolveProductIdentifier(searchTerm);
        if (product) {
          return {
            ok: true,
            operation,
            data: [product],
            reply: `**${product.name}** (\`${product.sku}\`) currently has **${product.stockQuantity}** units in stock (threshold: ${product.lowStockThreshold}).`,
          };
        }
      }
      const list = await productService.listProducts({ search: searchTerm, limit: 15 });
      return {
        ok: true,
        operation,
        data: list.items,
        reply: `Checked stock for ${list.items.length} product(s).`,
      };
    }

    case 'update_stock': {
      if (!['admin', 'inventory_manager'].includes(role)) {
        return {
          ok: false,
          reply: 'Permission denied: Analyst accounts have read-only access and cannot modify stock.',
        };
      }
      const target = await resolveProductIdentifier(params.identifier || params.sku || params.name);
      if (!target) {
        return { ok: false, reply: 'Product not found. Please specify a valid SKU or product name.' };
      }
      const qty = Number(params.quantity);
      if (!Number.isFinite(qty) || qty < 0) {
        return { ok: false, reply: 'Please specify a valid non-negative quantity for the stock update.' };
      }
      const mode = ['set', 'increase', 'decrease'].includes(params.mode) ? params.mode : 'set';
      const { product, history } = await inventoryService.updateProductStock({
        productId: target._id,
        size: params.size,
        mode,
        quantity: qty,
        reason: params.reason || 'Updated via AI Assistant',
        updatedBy: actorLabel,
      });
      return {
        ok: true,
        operation,
        data: { product, history },
        reply: `Updated **${product.name}** (\`${product.sku}\`) stock from **${history.previousStock}** to **${history.updatedStock}** units.`,
      };
    }

    case 'find_low_stock': {
      const lowStockItems = await inventoryService.getLowStockProducts();
      return {
        ok: true,
        operation,
        data: lowStockItems,
        reply:
          lowStockItems.length > 0
            ? `Found **${lowStockItems.length}** low-stock or out-of-stock product(s) that need attention.`
            : 'All products are currently above their low-stock thresholds.',
      };
    }

    case 'sales_summary': {
      const report = await salesService.getSalesReport({
        startDate: params.startDate,
        endDate: params.endDate,
        limit: 500,
      });
      return {
        ok: true,
        operation,
        data: report.productSummary.slice(0, 5),
        reply: `Sales Summary: **${report.summary.totalOrders}** orders, **${report.summary.totalQuantitySold}** units sold, totaling **$${report.summary.totalRevenue.toLocaleString()}** in revenue. Top 5 selling products:`,
      };
    }

    case 'top_selling_products': {
      const limit = Math.min(20, Math.max(1, Number(params.limit) || 5));
      const report = await salesService.getSalesReport({ limit: 500 });
      const top = report.productSummary.slice(0, limit);
      return {
        ok: true,
        operation,
        data: top,
        reply: `Here are the top **${top.length}** best-selling products ranked by revenue.`,
      };
    }

    case 'sales_report': {
      const report = await salesService.getSalesReport({
        startDate: params.startDate,
        endDate: params.endDate,
        orderId: params.orderId,
        limit: 25,
      });
      return {
        ok: true,
        operation,
        data: { summary: report.summary, productSummary: report.productSummary.slice(0, 10) },
        reply: `Generated sales report covering **${report.summary.totalOrders}** order(s) and **$${report.summary.totalRevenue.toLocaleString()}** revenue.`,
      };
    }

    case 'export_inventory': {
      const format = params.format === 'csv' ? 'csv' : 'xlsx';
      return {
        ok: true,
        operation,
        download: {
          type: 'inventory',
          format,
          endpoint: `/excel/export/inventory?format=${format}`,
          filename: `inventory-export.${format}`,
        },
        reply: `Prepared your **${format.toUpperCase()}** inventory export. Click the download button below if it does not start automatically.`,
      };
    }

    case 'export_sales': {
      const format = params.format === 'csv' ? 'csv' : 'xlsx';
      return {
        ok: true,
        operation,
        download: {
          type: 'sales',
          format,
          endpoint: `/excel/export/sales?format=${format}`,
          filename: `sales-export.${format}`,
        },
        reply: `Prepared your **${format.toUpperCase()}** sales export. Click the download button below if it does not start automatically.`,
      };
    }

    case 'help':
    default:
      return {
        ok: true,
        operation: 'help',
        reply:
          'I can help you search/add/update/delete products, check or update stock, list low-stock products, summarize or report sales, and export inventory or sales to Excel/CSV.',
      };
  }
}

/**
 * Sends a natural-language prompt to Gemini, validates the structured intent,
 * and executes the corresponding predefined backend service.
 */
async function processAiPrompt({ prompt, history = [], user, pendingAction = null, confirm = false }) {
  if (confirm && pendingAction && pendingAction.operation) {
    return executeOperation({
      operation: pendingAction.operation,
      params: pendingAction.params || {},
      user,
      confirm: true,
    });
  }

  if (!isGeminiConfigured()) {
    return {
      configured: false,
      ok: false,
      reply:
        'Gemini API key is not configured. Set GEMINI_API_KEY in your backend .env file and restart the backend server to use the AI Assistant.',
    };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
  const recentContext = Array.isArray(history)
    ? history
        .slice(-4)
        .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n')
    : '';

  const fullPrompt = `${SYSTEM_INSTRUCTIONS}\n\nRecent conversation context:\n${recentContext || 'None'}\n\nCurrent user prompt:\n${prompt}`;

  const modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  let response = null;
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      response = await ai.models.generateContent({
        model: modelName,
        contents: fullPrompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      });
      break;
    } catch (err) {
      lastError = err;
      const status = err?.status || err?.code;
      if ((status === 503 || status === 429) && attempt < 3) {
        await new Promise((r) => setTimeout(r, attempt * 800));
        continue;
      }
      throw err;
    }
  }
  if (!response) throw lastError;

  const parsed = parseGeminiJson(response.text);
  const operation = String(parsed.operation || 'help').trim();
  const params = parsed.params && typeof parsed.params === 'object' ? parsed.params : {};

  const result = await executeOperation({ operation, params, user, confirm: false });
  return {
    configured: true,
    interpretedIntent: { operation, params, explanation: parsed.explanation || '' },
    ...result,
  };
}

module.exports = {
  isGeminiConfigured,
  processAiPrompt,
  executeOperation,
};
