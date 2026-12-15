# Authentication & Role-Based Access Control (RBAC)

## 1. Human Authentication

Human operators authenticate via `POST /api/auth/login` with email and password:
- Passwords are salted and hashed with **bcrypt** (`bcryptjs`) in the `User` Mongoose pre-save hook (`select: false` ensures password hashes are never returned in normal queries).
- On login, the backend validates the password and account `isActive` status, then signs a **JWT** (`7d` expiry) containing `{ id, role }`.
- Protected routes apply `protect` middleware (`backend/middleware/auth.js`), which verifies the `Authorization: Bearer <token>` header and loads the active user from MongoDB.
- Unauthenticated visitors in the React frontend are redirected to `/login` by `ProtectedRoute`.

## 2. Human Roles & Permissions

Role enforcement is handled on the backend by `authorize(...roles)`:

| Capability | Admin (`admin`) | Inventory Manager (`inventory_manager`) | Analyst (`analyst`) |
| --- | :---: | :---: | :---: |
| View Dashboard, Products, Inventory, Sales | Yes | Yes | Yes |
| Export Inventory / Sales (Excel & CSV) | Yes | Yes | Yes |
| Add / Edit / Delete Products | Yes | No | No |
| Update Stock & Import Inventory Excel/CSV | Yes | Yes | No |
| Manage AI Agents & API Keys | Yes | No | No |
| Manage Users & Assign Roles | Yes | No | No |
| Edit Store Settings | Yes | No | No |
| AI Assistant Operations | All allowed | Read + Stock updates | Read-only queries |

Users **cannot** elevate or modify their own role through `PUT /api/auth/profile` (explicitly blocked with HTTP `403`).

## 3. Agent Authentication & API Key Validation

External scripts and the MCP server authenticate against `/api/agent/*` using API keys:
1. When an Admin registers an agent via `POST /api/agents`, the backend generates a random `agk_...` key.
2. Only the **SHA-256 hash** (`apiKeyHash`) and a short display prefix (`keyPrefix`) are persisted in MongoDB. The raw key is returned **once** at creation time.
3. Incoming requests to `/api/agent/*` pass the key in `x-api-key` (or `Authorization: Bearer <key>`).
4. `agentProtect(requiredPermission)` hashes the incoming key, looks up the matching `Agent` record, verifies `isActive === true`, and updates `lastUsedAt`.

## 4. Agent Permission Checks

Agents have one of two permission levels:
- `read`: Allowed to call `GET /api/agent/products`, `GET /api/agent/products/:id`, `GET /api/agent/inventory`, `GET /api/agent/inventory/low-stock`, and `GET /api/agent/sales`. Blocked (`403`) from `POST /api/agent/inventory/update`.
- `write`: Allowed to call all read endpoints **plus** `POST /api/agent/inventory/update`. Every stock mutation initiated by an agent is recorded in `InventoryHistory` with `updatedBy: "Agent: <name>"`.
