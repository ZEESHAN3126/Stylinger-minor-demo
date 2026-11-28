# Project status

Last updated: 2026-11-28. Everything below was run against the **local** Supabase stack (Docker) unless stated
otherwise.

## Release checks (local)

| Check | Command / method | Result |
|---|---|---|
| Migrations from scratch | `supabase db reset` (001–024) | 24 applied, no errors |
| Migration rollback | `supabase/rollback/024…009_down.sql`, then schema fingerprint | identical to the 001–008 schema (columns, constraints, indexes, policies, enums, triggers, buckets) |
| Idempotent re-apply | 009–024 re-run with `psql -v ON_ERROR_STOP=1` | no errors |
| pgTAP: schema, RLS, constraints, workflows | `supabase test db` | **289 / 289** (empty database and with demo data) |
| plpgsql lint | `supabase db lint --level warning` | 0 issues |
| HTTP smoke: GoTrue, PostgREST, Storage | `python supabase/tests/http/local_api_smoke.py` | **23 / 23** |
| Backend (FastAPI + local Supabase) | `pytest` in `python:3.12-slim` | **9 / 9** |
| Frontend production build | `npm run build` | pass |
| Frontend build for Vercel | `VERCEL=1 npm run build` | Build Output API v3 (`__server` Node.js function + static) |
| TypeScript | `npx tsc --noEmit` | 0 errors |
| Firebase | `grep -r firebase frontend/src frontend/package.json` | none |
| Demo seed | `backend/scripts/seed_demo.py --local` (run twice) | idempotent |
| Responsive (UI-010) | in-app browser, 360 px | no horizontal page scroll on public and merchant pages |

### Browser walk-through (local, 2026-11-28)

Registration with role and password policy · sign-in blocked until e-mail verified · verification link ·
merchant store application (field validation) → Pending · product with sizes and variant price (price
validation) · per-size stock change persisted after reload · sign-out and protected-route redirect ·
operator-created administrator forced to change password · application approval · administrator kept out of
merchant and customer areas · customer catalogue showing only the verified store's product with
availability labels (network payload checked: no quantities) · wardrobe add with validation · rule-based
outfit suggestions and the "no outfit" message · QR manual lookup (unknown code and product code) · same flow
re-checked with the seeded demo accounts after the same-origin API change.

## What the database tests cover

| Suite | Assertions | Covers |
|---|---|---|
| `01_schema_security.sql` | 60 | tables, enums, constraints, RLS on every table, grants, function hardening, buckets, seed |
| `02_roles_auth.sql` | 35 | secure sign-up, role immutability, protected profile fields, administrator creation, lockout |
| `03_stores.sql` | 54 | one store per merchant, approval transitions, re-verification, notifications, visibility, e-mail gate |
| `04_products_inventory.sql` | 64 | ownership, per-store SKU, price/stock rules, sizes, totals, low-stock alerts, catalogue, QR, archive/purge |
| `05_wardrobe_outfits.sql` | 36 | wardrobe isolation, administrator exclusion, mandatory fields, outfit rules, nothing persisted |
| `06_orders_notifications_storage.sql` | 40 | read-only orders, snapshots, notification scoping, storage path ownership |

## Hosted deployment (2026-11-28)

| Item | Status |
|---|---|
| GitHub repository | `main` = initial release; `preview` = release + hosting fixes (migration 025, explicit service frameworks) |
| Hosted Supabase demo project | `Stylinger-minor-demo` (separate demo project, Seoul). Migrations 001–025 applied; `public`/`app_private` schema identical to the locally tested schema (schema dump diff = 0 lines); RLS on all 28 tables; 6 buckets, in-scope buckets 2 MB JPEG/PNG; retention cron jobs scheduled |
| Hosted Auth | e-mail sign-up with confirmation, min 8 chars with lower/upper/digit/symbol, recovery OTP 30 min, Site URL + redirect URLs = the Vercel preview alias |
| Demo data | `seed_demo.py`: demo customer, merchant (VERIFIED store, 3 products), administrator, wardrobe items |
| Vercel | one project, Framework = **Services**, services `frontend` (TanStack Start) + `backend` (FastAPI), `/api/*` → backend |
| Preview | built from the `preview` branch; Vercel Authentication applies to preview deployments only |
| Custom domain | `stylinger.in` → 308 → **https://www.stylinger.in** (primary), Let's Encrypt TLS, HSTS; Supabase Auth Site URL `https://stylinger.in`, redirect URLs for both hosts (verified: allowed hosts kept, unknown hosts fall back to the Site URL) |
| Production | **live: https://stylinger-minor-demo.vercel.app** (`main`, promoted 2026-11-28 after the preview checks); Supabase Auth Site URL and redirects point at it |

### Custom-domain verification (www.stylinger.in, 2026-11-28)

| Check | Result |
|---|---|
| HTTPS / redirects | http → https; `stylinger.in/<path>` → `www.stylinger.in/<path>` (308); certificates valid |
| Routes | `/`, `/login`, `/app`, `/merchant`, `/admin`, `/api/v1/health`, `/api/docs`, `/api/openapi.json` → 200 |
| Deployed FastAPI | 4 / 4: login + `/api/v1/me` for customer, merchant, administrator; lockout on the 5th failure |
| Browser | customer wardrobe item added and persisted; merchant stock change persisted; administrator sees the pending application and is kept out of merchant pages; same-origin `POST /api/v1/auth/login` on www.stylinger.in |

### Production verification (public URL, no bypass, hosted database)

| Check | Result |
|---|---|
| Public routes | `/`, `/login`, `/register`, `/app`, `/merchant`, `/admin`, `/api/v1/health`, `/api/docs`, `/api/openapi.json` → 200 |
| Deployed FastAPI | 7 / 7: sign-in + `/api/v1/me` for customer, merchant and administrator; invalid token → 401; lockout on the 5th failure; locked account rejects the correct password; OpenAPI lists the auth endpoints |
| Browser, customer | sign-in, dashboard, catalogue, wardrobe (data from the preview session persisted), Casual suggestions, sign-out |
| Browser, merchant | sign-in, stock change persisted after reload |
| Browser, administrator | sign-in, pending application listed, kept out of the customer area; no console errors |

### Hosted verification (preview URL + hosted database)

| Check | Result |
|---|---|
| HTTP smoke against the hosted project (`local_api_smoke.py --hosted`) | 23 / 23 |
| Role/ownership checks with real user JWTs (rejection notification, verified-only stores, admin sees no wardrobe/products, other merchant cannot read/modify/archive) | 9 / 9 + valid-payload takeover attempt → 42501 |
| Deployed FastAPI (`/api/v1/auth/login`, `/api/v1/me`, lockout, generic message, safe 422) | 8 / 8 |
| Routing | `/`, `/login` → frontend; `/api/v1/health`, `/api/docs`, `/api/openapi.json` → FastAPI |
| Browser, customer | sign-in via same-origin `/api`, dashboard, verified stores, catalogue with availability labels, wardrobe item added and persisted after reload, Casual → 4 outfits, Winter → FR-040 message, sign-out, protected route redirect |
| Browser, merchant | sign-in, Verified status, product with 3 sizes + variant price created, stock change persisted after reload |
| Browser, administrator | sign-in, pending applications listed, approve one, reject one with reason, kept out of customer and merchant areas |

## Known limitations and open work

- **QR scanning**: manual code entry only; camera scanning (FR-056, FR-060) is not implemented.
- **Orders**: tables, read-only views and RLS are done; there is no import from an order data source yet (SDD gap G-10), so order pages show the empty state.
- **Store logo upload**: bucket and policy exist; no upload control in the UI.
- **Merchant registration** (FR-153): the store application is submitted after the merchant's first sign-in, not inside the sign-up form.
- **Reports**: inventory, catalogue, pricing and low-stock reports are computed in the browser from the merchant's own rows; no charts, no reporting period, no FastAPI report endpoints yet.
- **Session timeout** (FR-151): 30-minute idle sign-out implemented, not yet tested.
- **Account recovery** (FR-008): pages exist and the 30-minute OTP is configured; not tested end to end.
- **Not done**: Playwright end-to-end suite, accessibility (axe / WCAG 2.1 AA) audit, k6 load test (NFR-001..008), daily backups (NFR-028), account deletion (G-19).
- **Placeholders**: product categories and outfit rules are placeholders until SRS Appendix B and the colour rule (G-1, G-2) are supplied.
- **Legacy pages**: early-access/waitlist pages from the earlier prototype are still present but are not on any role path.
- **E-mail**: the hosted project uses Supabase's default mailer, which only delivers to organisation members, so new public sign-ups cannot receive confirmation e-mails until custom SMTP is configured. Demo accounts are pre-confirmed.
- **Leaked-password protection** is a paid Supabase Auth feature and is not enabled.
- **AI virtual try-on (FASHN VTON + LoRA)**: separate research component, **not integrated and not trained** in this repository; see `ai-vton-integration-plan.md`.

Requirement-level status: `requirement-implementation-matrix.md`.
