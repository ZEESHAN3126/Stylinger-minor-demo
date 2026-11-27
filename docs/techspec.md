# Technical Specification: Stylinger (Navrachana University minor project)

Authorities: SRS v1.3 (functional), SDD v1.3 (design), and the FASHN VTON 1.5 literature review (AI). All three are in `docs/reference/`.
Existing docs reconciled: the repo had no `docs/` folder. Two earlier documents exist only in git history: `database_documentation.md` (added `0b6bc48`, deleted `ac684d5`) describes the same 23-table schema as `supabase/migrations`, and `WEBSITE_CURRENT_STATE.md` (branch `3d-stylinger`) covers the landing-page design only. Neither conflicts with this spec; this spec supersedes them for the minor project.

## 1. Architecture

```
Browser (React 19 + TanStack Start/Router, Vite, Tailwind/shadcn)
  │  supabase-js (anon key + user JWT)          │ fetch (Bearer user JWT)
  ▼                                             ▼
Supabase (Free plan, isolated project/local)   FastAPI (Docker) /api/v1, for business logic that
  ├─ Auth (email+password, email confirm,        RLS can't express:
  │        recovery 30 min)                      ├─ POST /auth/login (lockout FR-150, generic msg FR-007)
  ├─ Postgres + RLS  ← source of truth            ├─ GET  /reports/* (period filter, CSV export, FR-130/131)
  │   tables, triggers, RPCs (catalog,            ├─ POST /admin/* only if RPCs are insufficient
  │   suggest_outfits, resolve_qr, store         └─ uses service-role key server-side ONLY; re-checks role
  │   approval)                                      and ownership (NFR-029)
  └─ Storage (product-images, wardrobe-images,
              store-logos; JPEG/PNG ≤ 2 MB)

Separate, isolated: VTON inference service (Python, GPU). Not called by the app until the
"integrated" milestone; see ai-vton-integration-plan.md. Out of SRS scope (TBD-010/OR-019).
```

Decision rules:
- **Prefer Postgres (constraints, RLS, SECURITY DEFINER RPCs)** for anything that is data integrity or authorisation. RLS is the last line of defence even when FastAPI is used.
- **FastAPI only** for logic that needs secrets, cross-request state, or Auth Admin APIs: lockout, admin provisioning script, CSV export, purge of storage objects.
- No Firebase/Firestore SDKs, env vars or code in this branch. No external AI/recommendation calls; drop `google-generativeai` from `backend/requirements.txt` in Phase 4.

## 2. Stack versions (from `frontend/package.json` @ 096cdf1)
React 19, `@tanstack/react-start` ^1.168, `@tanstack/react-query`, `@supabase/supabase-js` ^2.110, `@supabase/ssr` ^0.12, zod, react-hook-form, shadcn/radix UI, `@lovable.dev/vite-tanstack-config`. Backend: FastAPI 0.115, pydantic 2.8, Python 3.12 image (Docker; the host has Python 3.14, which these pins don't support).

## 3. Environments

| Env | Supabase | FastAPI | Notes |
|---|---|---|---|
| local | `supabase start` (Docker, ports 54321–54324) | `docker compose up backend` mapped to host **8800** (8000 sits inside the Windows excluded range 7979–8078) | default for development and RLS tests |
| test | separate Free project "stylinger-minor-test" (optional) | same | for demos from other machines |
| production | existing "Stylinger" project | — | **no changes** from this branch without approval |

Env vars (names only; values live in untracked `.env`):
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL` (frontend); `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET` or a JWKS URL (backend). The service-role key is never shipped to the browser and never committed.

## 4. Auth design
- Sign-up collects full name, e-mail, password and role ∈ {Customer, Merchant} (FR-002). The role goes in user metadata and the trigger whitelists it; merchants also submit store details in the same flow, which `register_store()` turns into a PENDING application (FR-153).
- E-mail confirmation is required (`enable_confirmations=true`, FR-149). The recovery link expires in 30 min (FR-008).
- Password policy (FR-004): enforced client-side (zod) and in FastAPI. Supabase Auth's own policy is set to min 8 plus "lower, upper, digits, symbols". The "not equal to e-mail" rule is checked client-side and in FastAPI.
- Lockout (FR-150): login goes through FastAPI (see the migration plan, M-02).
- Inactivity (FR-151): a client idle timer (30 min with no request) calls `signOut()` and redirects to `/login`. A short JWT expiry (`jwt_expiry` ≤ 1800) backs it up on the server. Supabase's session inactivity-timeout setting needs a paid plan.
- Admin (FR-177): operator script only, with `must_change_password` forcing `/change-password` after login.
- Routing after login: customer → `/app`; merchant → `/merchant` (or `/merchant/status` when the store is not VERIFIED, FR-173); admin → `/admin`.

## 5. Data
See `schema.md` (target model) and `supabase-schema-reconciliation.md` / `supabase-migration-plan.md` (delta from the existing schema).

## 6. Non-functional approach
- Performance (NFR-001..008): paginated RPCs, trigram + (store_id, sku) indexes, one query per screen action through React Query. k6 load test against the test project with 10k products and 5k users. A Free-plan limit (500 MB DB) means that test may need a local instance.
- Security (NFR-016..030): RLS on every table, column guards, SECURITY DEFINER with an empty search_path, the Supabase security advisor clean, no secrets in the client, generic auth errors.
- Accessibility (NFR-051..054): axe-core checks in Playwright, WCAG 2.1 AA.
- Backup (NFR-028): Free has no managed daily backups with 30-day retention. A scheduled `pg_dump` (GitHub Action or a local Task Scheduler job) to private storage, kept 30 days. Recorded as a known constraint.
