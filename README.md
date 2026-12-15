# Agentic E-Commerce Admin & Inventory Management System

A full-stack university assessment project implementing an athletic e-commerce admin console, role-based access control, Excel/CSV bulk inventory processing, a Google Gemini natural-language assistant, agent-facing JSON APIs, and a standalone TypeScript MCP server.

> **Disclaimer:** Product data in this repository uses a Nike-inspired demonstration catalog (*StrideLab Athletics*) for educational purposes only and does not claim to be an official Nike catalog.

---

## Live Deployment Links

- **Public GitHub Repository:** https://github.com/pmsince2006/agentic-ecommerce-admin
- **Frontend Admin Dashboard (Vercel):** https://agentic-ecommerce-admin-kappa.vercel.app
- **Backend API (Render):** https://agentic-ecommerce-backend-qzm6.onrender.com (Health check: `/api/health`)
- **MCP Server (Render):** https://agentic-ecommerce-mcp-i53p.onrender.com/mcp (Health check: `/health`)

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, MongoDB / Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Multer, SheetJS (`xlsx`), `@google/genai`
- **MCP Server:** TypeScript, `@modelcontextprotocol/sdk` (Streamable HTTP transport), Express, Zod

---

## Project Structure

```text
agentic-ecommerce-admin/
├── frontend/                  # React + Vite Admin Dashboard
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vercel.json
│   └── package.json
├── backend/                   # Express.js + Mongoose API
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── uploads/
│   ├── server.js
│   └── package.json
├── mcp-server/                # Standalone TypeScript MCP Server
│   ├── src/
│   │   ├── tools/
│   │   ├── apiClient.ts
│   │   └── index.ts
│   ├── tsconfig.json
│   └── package.json
├── sample-data/
│   ├── inventory.xlsx         # Ready-to-upload stock update sheet
│   └── sales.csv              # Sample sales export
├── docs/
│   ├── architecture.md
│   ├── auth-rbac.md
│   └── setup-prompt.md
├── .env.example
├── .gitignore
├── render.yaml
└── README.md
```

---

## Environment Variables

Copy `.env.example` values into service-specific `.env` files (never commit `.env` files):

### `backend/.env`
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/agentic-ecommerce?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_string
GEMINI_API_KEY=replace_with_your_google_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5000
FRONTEND_URL=http://localhost:5173
```

### `mcp-server/.env`
```env
BACKEND_API_URL=http://localhost:5000
AGENT_API_KEY=replace_with_generated_agent_api_key
MCP_PORT=5001
```

### `frontend/.env`
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Installation & Local Execution

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../mcp-server && npm install
cd ../frontend && npm install
```

### 2. Seed MongoDB Database
Creates 3 demo users, 22 products across 5 categories, 36 sales records, inventory history, and regenerates `sample-data/inventory.xlsx` and `sample-data/sales.csv`.
```bash
cd backend
npm run seed
```

### 3. Run Locally (3 Terminals)
```bash
# Terminal 1 - Backend API (port 5000)
cd backend
npm run dev

# Terminal 2 - Frontend Dashboard (port 5173)
cd frontend
npm run dev

# Terminal 3 - MCP Server (port 5001)
cd mcp-server
npm run build && npm start
```

---

## Demo Login Credentials

| Role | Email | Password | Access Level |
| --- | --- | --- | --- |
| **Admin** | `admin@stridelab.demo` | `Admin@123` | Full access (CRUD, Inventory, Agents, Users, Settings) |
| **Inventory Manager** | `inventory@stridelab.demo` | `Inventory@123` | View products/sales, update stock, Excel import/export |
| **Analyst** | `analyst@stridelab.demo` | `Analyst@123` | Read-only access to dashboards, products, sales, exports |

---

## Example AI Assistant Prompts

- `"Show me all low-stock products"`
- `"Search running shoes"`
- `"What are our top 5 selling products?"`
- `"Give me a sales summary"`
- `"Update stock of SL-RUN-101 to 55 units"`
- `"Add product AeroZoom Trail 2, SKU SL-RUN-199, category Running Shoes, price 145, stock 20"`
- `"Delete product SL-RUN-199"` *(triggers confirmation button before executing)*
- `"Export inventory to Excel"`

---

## Agent-Facing JSON API Examples

Create an Agent key in **AI Agents** (logged in as Admin), then send requests with `x-api-key` (against `https://agentic-ecommerce-backend-qzm6.onrender.com` in production or `http://localhost:5000` locally):

```bash
# Read products (works with read or write permission)
curl -H "x-api-key: <YOUR_AGENT_API_KEY>" https://agentic-ecommerce-backend-qzm6.onrender.com/api/agent/products

# Read low-stock products
curl -H "x-api-key: <YOUR_AGENT_API_KEY>" https://agentic-ecommerce-backend-qzm6.onrender.com/api/agent/inventory/low-stock

# Read sales summary
curl -H "x-api-key: <YOUR_AGENT_API_KEY>" https://agentic-ecommerce-backend-qzm6.onrender.com/api/agent/sales

# Update inventory (requires write permission)
curl -X POST https://agentic-ecommerce-backend-qzm6.onrender.com/api/agent/inventory/update \
  -H "Content-Type: application/json" \
  -H "x-api-key: <YOUR_WRITE_AGENT_API_KEY>" \
  -d '{"sku":"SL-RUN-101","mode":"increase","quantity":5,"reason":"Agent replenishment"}'
```

---

## MCP Server Setup & Client Configuration

The MCP server exposes 5 tools over Streamable HTTP at `POST /mcp`:
1. `get_products`
2. `get_inventory`
3. `get_low_stock_products`
4. `get_sales_summary`
5. `update_inventory`

### Sample MCP Client Configuration (Production)
```json
{
  "mcpServers": {
    "agentic-ecommerce": {
      "type": "streamable-http",
      "url": "https://agentic-ecommerce-mcp-i53p.onrender.com/mcp",
      "headers": {
        "x-api-key": "<YOUR_AGENT_API_KEY>"
      }
    }
  }
}
```
*(For local development, point `"url"` to `http://localhost:5001/mcp`. You can also configure `AGENT_API_KEY` directly in the server's environment variables if your MCP client does not send custom headers.)*

---

## Deployment Instructions

### 1. MongoDB Atlas
1. Create a free M0 cluster in MongoDB Atlas and create a database user.
2. Allow network access (`0.0.0.0/0` for Render services).
3. Copy the connection string into `MONGODB_URI` and run `npm run seed` once against Atlas.

### 2. Backend & MCP Server on Render
This repository includes `render.yaml`:
- **Backend Web Service:** Root `backend`, Build `npm install`, Start `npm start`, Health Check `/api/health`.
- **MCP Web Service:** Root `mcp-server`, Build `npm install && npm run build`, Start `npm start`, Health Check `/health`.
- Set `FRONTEND_URL` on Backend to your Vercel URL, and `BACKEND_API_URL` on MCP Server to your Render Backend URL.

### 3. Frontend on Vercel
1. Import the repository in Vercel with Root Directory set to `frontend`.
2. Add environment variable `VITE_API_URL=https://agentic-ecommerce-backend-qzm6.onrender.com/api`.
3. `frontend/vercel.json` is preconfigured for React Router SPA rewrites.
