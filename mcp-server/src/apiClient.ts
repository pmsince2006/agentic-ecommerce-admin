export interface BackendCallOptions {
  method?: 'GET' | 'POST';
  path: string;
  query?: Record<string, string | number | undefined>;
  body?: Record<string, unknown>;
  apiKey?: string;
}

/**
 * Calls the backend Agent JSON API (/api/agent/*) using the configured AGENT_API_KEY
 * or an explicit x-api-key passed by the MCP client.
 */
export async function callBackendAgentApi<T = unknown>({
  method = 'GET',
  path,
  query,
  body,
  apiKey,
}: BackendCallOptions): Promise<T> {
  const baseUrl = (process.env.BACKEND_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  const resolvedKey = (apiKey || process.env.AGENT_API_KEY || '').trim();

  if (!resolvedKey || resolvedKey.startsWith('replace_with_')) {
    throw new Error(
      'AGENT_API_KEY is not configured. Set AGENT_API_KEY in mcp-server .env or pass x-api-key header.'
    );
  }

  const url = new URL(`${baseUrl}${path}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== '') {
        url.searchParams.set(k, String(v));
      }
    }
  }

  const response = await fetch(url.toString(), {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': resolvedKey,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string;
    [key: string]: unknown;
  };

  if (!response.ok) {
    throw new Error(payload.message || `Backend API error (${response.status})`);
  }

  return payload as T;
}
