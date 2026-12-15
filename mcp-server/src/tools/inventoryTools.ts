import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { callBackendAgentApi } from '../apiClient.js';

function formatResult(data: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function formatError(error: unknown) {
  const message = error instanceof Error ? error.message : 'Unknown error';
  return {
    isError: true,
    content: [
      {
        type: 'text' as const,
        text: `Tool error: ${message}`,
      },
    ],
  };
}

/**
 * Registers the 5 inventory and product tools on the given McpServer instance.
 */
export function registerInventoryTools(server: McpServer, requestApiKey?: string) {
  server.registerTool(
    'get_products',
    {
      title: 'Get Products',
      description: 'List or search products in the catalog with optional category filter and pagination.',
      inputSchema: {
        search: z.string().optional().describe('Search by product name or SKU'),
        category: z.string().optional().describe('Filter by product category'),
        page: z.number().int().min(1).optional().describe('Page number (default 1)'),
        limit: z.number().int().min(1).max(100).optional().describe('Results per page (default 20)'),
      },
    },
    async ({ search, category, page, limit }) => {
      try {
        const result = await callBackendAgentApi({
          path: '/api/agent/products',
          query: { search, category, page, limit },
          apiKey: requestApiKey,
        });
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.registerTool(
    'get_inventory',
    {
      title: 'Get Inventory',
      description: 'Fetch current stock levels, sizes, and stock status for products.',
      inputSchema: {
        search: z.string().optional().describe('Search by product name or SKU'),
        category: z.string().optional().describe('Filter by product category'),
        limit: z.number().int().min(1).max(100).optional().describe('Max items to return'),
      },
    },
    async ({ search, category, limit }) => {
      try {
        const result = await callBackendAgentApi({
          path: '/api/agent/inventory',
          query: { search, category, limit },
          apiKey: requestApiKey,
        });
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.registerTool(
    'get_low_stock_products',
    {
      title: 'Get Low Stock Products',
      description: 'Retrieve all products whose stock quantity is at or below their low-stock threshold.',
      inputSchema: {},
    },
    async () => {
      try {
        const result = await callBackendAgentApi({
          path: '/api/agent/inventory/low-stock',
          apiKey: requestApiKey,
        });
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.registerTool(
    'get_sales_summary',
    {
      title: 'Get Sales Summary',
      description: 'Get total revenue, units sold, order counts, and top products for an optional date range.',
      inputSchema: {
        startDate: z.string().optional().describe('Start date in YYYY-MM-DD format'),
        endDate: z.string().optional().describe('End date in YYYY-MM-DD format'),
        orderId: z.string().optional().describe('Optional order ID filter'),
      },
    },
    async ({ startDate, endDate, orderId }) => {
      try {
        const result = await callBackendAgentApi({
          path: '/api/agent/sales',
          query: { startDate, endDate, orderId, limit: 20 },
          apiKey: requestApiKey,
        });
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.registerTool(
    'update_inventory',
    {
      title: 'Update Inventory',
      description:
        'Update product stock quantity by SKU or productId. Requires an Agent API key with write permissions.',
      inputSchema: {
        sku: z.string().optional().describe('Product SKU (e.g., SL-RUN-101)'),
        productId: z.string().optional().describe('MongoDB product ID'),
        size: z.string().optional().describe('Optional size variant (e.g., US 9, M)'),
        mode: z
          .enum(['set', 'increase', 'decrease'])
          .optional()
          .describe('Update mode: set (default), increase, or decrease'),
        quantity: z.number().int().min(0).describe('Quantity to set, increase, or decrease'),
        reason: z.string().optional().describe('Reason for inventory adjustment'),
      },
    },
    async ({ sku, productId, size, mode, quantity, reason }) => {
      try {
        const result = await callBackendAgentApi({
          method: 'POST',
          path: '/api/agent/inventory/update',
          body: { sku, productId, size, mode: mode || 'set', quantity, reason },
          apiKey: requestApiKey,
        });
        return formatResult(result);
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
