# Stylinger — College Minor Project

Stylinger is a fashion retail web application for local clothing stores and their customers, built
as a college minor project against the **Stylinger SRS v1.3** and **SDD v1.3**. It has three roles:

| Role | What they can do |
|---|---|
| **Customer** | Browse products of verified stores (availability per size, ₹ prices), manage a private wardrobe, get rule-based outfit suggestions by occasion/weather, look up product/store QR codes, view stores, orders (read-only) and notifications |
| **Merchant** | Register one store (Pending → Verified by the administrator), manage products with per-size stock and variant prices, low-stock alerts, reports with CSV export, QR values, orders (read-only), store settings |
| **Administrator** | Review store applications (approve / reject with reason). No access to customer wardrobes or merchant inventory (FR-165) |

**Live demo:** https://www.stylinger.in (also https://stylinger-minor-demo.vercel.app) — one Vercel project (frontend + FastAPI on the
same domain, API docs at [`/api/docs`](https://www.stylinger.in/api/docs)) backed by a
separate hosted Supabase demo database. Demo accounts (customer, merchant, administrator) are shared
with the examiners separately; new public sign-ups need custom SMTP (see `docs/PROJECT_STATUS.md`).

> The AI virtual try-on (FASHN VTON 1.5 + LoRA) is a **separate research component** and is **not**
> part of this application. See [`docs/ai-vton-integration-plan.md`](docs/ai-vton-integration-plan.md).

## Architecture

```
Browser ──► one domain ──┬── /api/*  ─► FastAPI (backend/)      login proxy with lockout, /api/docs
                         └── /*      ─► TanStack Start (frontend/) React 19 + Vite + Tailwind
                                         │
                                         ▼
                              Supabase: Postgres + RLS, Auth, Storage, pg_cron
```

- **Database is the security boundary:** every table has Row Level Security; role and ownership rules,
  store-approval transitions, stock and price rules are enforced in Postgres (migrations 009–024).
- **Frontend** talks to Supabase with the user's JWT (RLS applies) and to FastAPI for sign-in.
- **FastAPI** adds what Supabase Auth on the Free plan cannot: per-account lockout (5 failures →
  15 minutes) with one generic error message.

Details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · data model: [`docs/schema.md`](docs/schema.md)

## Repository layout

| Path | Contents |
|---|---|
| `frontend/` | TanStack Start app (routes in `src/routes`, data access in `src/lib/api.ts`) |
| `backend/` | FastAPI app (`main.py`, `app/`), tests (`tests/`), operator scripts (`scripts/`) |
| `supabase/migrations/` | `001–008` original schema, `009–024` minor-project implementation |
| `supabase/rollback/` | down scripts for `009–024` (local/test databases only) |
| `supabase/tests/` | pgTAP suites (`0*.sql`) and an HTTP smoke test (`http/`) |
| `docs/` | architecture, deployment, status, requirement matrix, test plan |
| `vercel.json` | one Vercel project with two services (frontend + backend) |

## Local setup

Prerequisites: Docker Desktop, Node.js 20+, Python 3.12 (or Docker), Supabase CLI 2.x
(`npm i supabase --prefix <tools-dir>` or Scoop).

```bash
# 1. Database (local Docker stack; applies migrations 001–024)
supabase start
supabase status -o env          # shows local API URL, anon key, service-role key

# 2. Backend
cp backend/.env.example backend/.env.local   # fill SUPABASE_URL / keys from `supabase status`
cd backend && pip install -r requirements-dev.txt
uvicorn main:app --port 8300   # Swagger: http://localhost:8300/api/docs

# 3. Frontend
cp frontend/.env.example frontend/.env.local # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY,
                                             # VITE_API_BASE_URL=http://localhost:8300
cd frontend && npm install && npm run dev

# 4. Demo accounts and sample data (local)
DEMO_PASSWORD='<choose one>' python backend/scripts/seed_demo.py --local
```

`.env`, `.env.local` and Supabase keys are git-ignored. Never put the service-role key in a `VITE_*`
variable. Ports 8000/8080 may be reserved on Windows; any free port works for the backend.

## Tests

| Suite | Command | Last result (local, 2026-11-28) |
|---|---|---|
| pgTAP: schema, RLS, constraints, workflows | `supabase test db` | 289 / 289 |
| HTTP smoke: Auth, REST, Storage limits | `python supabase/tests/http/local_api_smoke.py` | 23 / 23 |
| Backend (FastAPI + local Supabase) | `cd backend && pytest` | 9 / 9 |
| Frontend build / types | `npm run build` · `npx tsc --noEmit` | pass / 0 errors |

## Deployment

One GitHub repository → one Vercel project (Vercel Services) → one public URL, backed by a separate
hosted Supabase **demo** project. Step by step: [`docs/VERCEL_DEPLOYMENT.md`](docs/VERCEL_DEPLOYMENT.md).

## Status and requirements

- Current status, evidence and limitations: [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md)
- SRS requirement matrix: [`docs/requirement-implementation-matrix.md`](docs/requirement-implementation-matrix.md)
- Test plan: [`docs/test-plan.md`](docs/test-plan.md)

The SRS/SDD and literature review are course documents and are not redistributed in this repository.
