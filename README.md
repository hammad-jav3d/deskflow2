# DeskFlow — Multi-Tenant Support-Ticket SaaS

Full-stack multi-tenant support-ticket platform built for **COMSATS University Islamabad — AWT (CSC337) Lab Assignment 4** using **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **TanStack Query 5**, **Zod**, and an **Express + TypeScript + SQLite (`sql.js`)** backend with **Server-Sent Events (SSE)**.

---

## Quick Start (5 Commands or Fewer)

### Option A: Local Development (4 Commands)

```bash
# 1. Install backend dependencies and start the API server (port 4000)
cd backend && npm install && npm run dev

# 2. In a second terminal, install frontend dependencies and start Next.js (port 3000)
cd frontend && npm install && npm run dev
```

Open **http://localhost:3000** in your browser.

### Option B: Docker Compose (1 Command)

```bash
docker compose up --build
```

- Frontend: **http://localhost:3000**
- Backend API: **http://localhost:4000/api/v1**

---

## Seeded Demo Accounts

All seeded accounts use password **`Password123!`**:

| Tenant | Role | Email | Capabilities |
| :--- | :--- | :--- | :--- |
| **Acme Corp** | `admin` | `admin@acme.com` | Full tenant access, ticket status transitions, `/admin/users` role management |
| **Acme Corp** | `agent` | `agent@acme.com` | View all Acme tickets, transition statuses (`open → in_progress → resolved → closed`), comment |
| **Acme Corp** | `customer` | `customer@acme.com` | Create tickets, view & comment on own tickets only (`403` on `/admin/users`) |
| **Globex Inc** | `admin` | `admin@globex.com` | Isolated second tenant (cannot see Acme tickets) |
| **Globex Inc** | `customer` | `customer@globex.com` | Isolated second tenant customer |

---

## Rendering Strategies (`npm run build` Route Table)

| Route | `next build` Symbol | Strategy | Justification |
| :--- | :--- | :--- | :--- |
| `/` | `○` (Static) | **SSG** | Public landing page contains no per-user data and is pre-rendered once at build time. |
| `/pricing` | `○` (`Revalidate: 2m`) | **ISR (120s)** | Fetches public plans from `GET /api/v1/plans` and refreshes cached HTML every 120 seconds. |
| `/login` | `○` (Static) | **SSG + Client Form** | Static page shell wraps the `"use client"` `LoginForm` for Zod validation and login requests. |
| `/register` | `○` (Static) | **SSG + Client Form** | Static page shell wraps the `"use client"` `RegisterForm` for Zod validation and company signup. |
| `/dashboard` | `ƒ` (Dynamic) | **SSR** | Authenticates via `httpOnly` cookie on every request and renders tenant-scoped stats and 5 recent tickets. |
| `/tickets` | `ƒ` (Dynamic) | **SSR + TanStack Query + Server Action** | Protects route on server, fetches filtered/paginated tickets via TanStack Query, and creates tickets via a Server Action. |
| `/tickets/[id]` | `ƒ` (Dynamic) | **SSR + Optimistic UI + SSE** | Loads ticket/comments on server (`notFound()`, `loading.tsx`, `error.tsx`), runs optimistic status updates with 409 rollback, and syncs live via SSE. |
| `/admin/users` | `ƒ` (Dynamic) | **SSR (Admin Only)** | Enforces admin-only access in middleware (403 rewrite) and Server Component before rendering tenant user role controls. |
| `/forbidden` | `ƒ` (Dynamic) | **SSR (403 Page)** | Displays the 403 Access Restricted view while preserving authenticated navigation context. |

---

## Testing Commands

```bash
# Frontend Jest + React Testing Library (6 suites / 9 tests)
cd frontend && npm test

# Frontend Lint, Typecheck & Production Build
cd frontend && npm run lint && npm run typecheck && npm run build

# Postman API Contract Suite via Newman (starts against running backend on :4000)
npx newman run postman/deskflow.postman_collection.json -e postman/deskflow.postman_environment.json

# Playwright End-to-End & Two-Browser Live-Update Acceptance Tests
cd frontend && npx playwright test
```

---

## Environment Variables & Deployment

Copy `.env.example`, `backend/.env.example`, and `frontend/.env.example` when configuring production hosts (never commit `.env` files):

- **Backend (Render / Railway / Fly.io / Docker)**:
  - `PORT=4000`
  - `DATABASE_PATH=./data/deskflow.db`
  - `JWT_ACCESS_SECRET=<strong-random-secret>`
  - `JWT_REFRESH_SECRET=<strong-random-secret>`
  - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
- **Frontend (Vercel — Root Directory: `frontend`)**:
  - `BACKEND_URL=https://<your-backend-host>`
  - `JWT_ACCESS_SECRET=<same-access-secret-as-backend>`
  - `NEXT_PUBLIC_APP_URL=https://<your-vercel-domain>.vercel.app`
