# Reusable Catalog Onboarding & Setup Prompt

Use the prompt template below whenever you want to onboard a new D2C brand catalog into this Agentic E-Commerce Admin & Inventory Management System.

---

## Prompt Template

```text
You are onboarding a new D2C brand catalog into our Agentic E-Commerce Admin & Inventory Management System.

INPUTS:
- Brand Website URL: {{BRAND_URL}}
- Product Spreadsheet Path (.csv or .xlsx): {{SPREADSHEET_PATH}}
- Backend API Base URL: {{BACKEND_API_URL}}
- MongoDB Connection URI: {{MONGODB_URI}}

TASKS:
1. Extract & Inspect Catalog Data:
   - Read the provided product CSV/XLSX file (and reference product descriptions/categories from {{BRAND_URL}} where needed).
   - Normalize brand names and avoid trademark misuse if creating demonstration catalogs.

2. Map to Application Product Schema (backend/models/Product.js):
   - name: string (required)
   - sku: uppercase unique string (required)
   - category: one of ["Running Shoes", "Basketball Shoes", "Lifestyle Sneakers", "Apparel", "Accessories"]
   - description: string
   - price: non-negative number
   - imageUrl: valid image URL string
   - sizes: array of { size: string, stock: number }
   - stockQuantity: sum of sizes[].stock (or non-negative integer)
   - lowStockThreshold: number (default 10)

3. Import into MongoDB:
   - Either extend backend/scripts/seed.js with the mapped product records and run `npm run seed`,
   - Or upload stock adjustments using `POST /api/excel/import` (or the Excel Import/Export UI page) with columns `sku` and `stockQuantity`.

4. Verify Admin API Access:
   - Log in as an Admin via `POST /api/auth/login` to obtain a JWT.
   - Verify products appear on `GET /api/products` and dashboard stats reflect the imported catalog on `GET /api/dashboard/summary`.

5. Verify Agent & MCP Access:
   - Register an Agent in the AI Agents page (or `POST /api/agents`) with `read` or `write` permission.
   - Test `GET /api/agent/products` with header `x-api-key: <AGENT_API_KEY>`.
   - Configure `AGENT_API_KEY` in `mcp-server/.env` and verify the `get_products` and `get_inventory` MCP tools return the imported brand catalog.
```
