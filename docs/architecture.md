# System Architecture

## Overview

The **Agentic E-Commerce Admin & Inventory Management System** is a three-tier full-stack application with an AI Assistant layer and a separate Model Context Protocol (MCP) server for external agent tooling.

## Architecture Diagram

```mermaid
flowchart LR
    User["Admin / Manager / Analyst<br/>(React + Vite Dashboard)"] -->|HTTPS + JWT| Backend["Express.js Backend API<br/>(/api/*)"]
    ExternalAgent["MCP Client / External Agent"] -->|Streamable HTTP| MCP["TypeScript MCP Server<br/>(/mcp)"]
    MCP -->|HTTPS + x-api-key| Backend
    DirectAgent["Custom Script / Agent"] -->|x-api-key| AgentAPI["Agent JSON API<br/>(/api/agent/*)"]
    AgentAPI --> Backend
    Backend -->|Mongoose ODM| MongoDB[("MongoDB Atlas / Local")]
    Backend -->|Structured JSON Intent| Gemini["Google Gemini API<br/>(@google/genai)"]
```

## Component Responsibilities

1. **Frontend (`frontend/`)**
   - Built with React, Vite, Tailwind CSS, Axios, Recharts, and Lucide React.
   - Communicates exclusively with the Express backend using JWT bearer tokens stored after login.
   - Never contains database credentials, JWT secrets, or Gemini API keys.

2. **Backend (`backend/`)**
   - Express.js REST API connected to MongoDB via Mongoose.
   - Provides human-facing routes (`/api/auth`, `/api/dashboard`, `/api/products`, `/api/inventory`, `/api/sales`, `/api/excel`, `/api/ai`, `/api/agents`, `/api/users`, `/api/settings`).
   - Provides dedicated agent-facing JSON endpoints (`/api/agent/*`) authenticated by hashed API keys.
   - Integrates with Google Gemini (`@google/genai`) to translate natural-language prompts into a strict whitelist of predefined operations—never allowing direct database query generation or arbitrary code execution.

3. **MCP Server (`mcp-server/`)**
   - Standalone TypeScript server built on `@modelcontextprotocol/sdk` using Streamable HTTP transport (`POST /mcp`).
   - Exposes 5 tools (`get_products`, `get_inventory`, `get_low_stock_products`, `get_sales_summary`, `update_inventory`).
   - Delegates every tool call to the Backend `/api/agent/*` endpoints using `AGENT_API_KEY` so authentication, permission checks, and inventory audit history are never bypassed.

4. **Database (`MongoDB`)**
   - Stores `User`, `Product`, `InventoryHistory`, `Sale`, `Agent` (hashed API keys only), and `Setting` collections.
