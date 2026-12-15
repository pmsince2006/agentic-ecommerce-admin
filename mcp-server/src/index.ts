import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { registerInventoryTools } from './tools/inventoryTools.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'agentic-ecommerce-mcp-server',
    transport: 'streamable-http',
    backendUrl: process.env.BACKEND_API_URL || 'http://localhost:5000',
    timestamp: new Date().toISOString(),
  });
});

app.post('/mcp', async (req: Request, res: Response) => {
  const headerKey = typeof req.headers['x-api-key'] === 'string' ? req.headers['x-api-key'] : undefined;
  const server = new McpServer({
    name: 'agentic-ecommerce-mcp',
    version: '1.0.0',
  });

  registerInventoryTools(server, headerKey);

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on('close', () => {
    transport.close().catch(() => {});
    server.close().catch(() => {});
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('MCP request error:', error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: {
          code: -32603,
          message: 'Internal MCP server error',
        },
        id: null,
      });
    }
  }
});

app.get('/mcp', (_req: Request, res: Response) => {
  res.status(405).json({
    jsonrpc: '2.0',
    error: {
      code: -32000,
      message: 'Method not allowed. Use POST /mcp for stateless Streamable HTTP requests.',
    },
    id: null,
  });
});

const MCP_PORT = Number(process.env.PORT || process.env.MCP_PORT || 5001);

app.listen(MCP_PORT, '0.0.0.0', () => {
  console.log(`MCP Server listening on port ${MCP_PORT} (POST /mcp)`);
});
