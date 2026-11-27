# Implementation Plan (Phase 4+). **Not started; awaiting approval**

Base: `minor-supabase` @ `096cdf1`. Order is chosen so security foundations land before features.

## Reuse assessment

| Asset | Where | Verdict |
|---|---|---|
| UI shell, design system, shadcn components, landing pages | `frontend/src/components`, `routes/index.tsx` etc. @096cdf1 | **Reuse** |
| Supabase client (`lib/supabase.ts`), auth context, login/register/verify/forgot/reset/callback routes | @096cdf1 | **Reuse and fix**: add role at signup, remove `onboarding.role` self-update, add guards, password policy, idle timeout |
| `lib/supabase-ssr.ts` | @096cdf1 | Reuse later if SSR loaders are needed; currently `@ts-nocheck` and imports `vinxi/http`. Verify it against the current TanStack Start version |
| Customer screens (`app.*`) | mock-data | **Reuse layout only**; replace data with Supabase queries/RPCs |
| Merchant inventory screens | `lib/db.ts` localStorage | **Reuse forms/layout**; replace data layer; redesign the stock field as a per-size editor |
| Early-access/waitlist onboarding | `onboarding.*`, `early-access.tsx` | **Legacy for the minor project**. Remove it from the minor routing (the startup flow lives on other branches) |
| FastAPI skeleton (`backend/main.py`, health, Dockerfile, compose) | @096cdf1 | **Reuse**; remap port 8000→8800 on the host; remove `firebase-admin`, `google-generativeai` |
| zishandev backend services (Firestore) | `736648c:backend/app/services/*` | **Reference only, don't merge.** Useful ideas: `VariantPublicResponse` (availability without quantity), validation models, report aggregation shapes. Not reusable as code: the Firestore client, the slug-URL QR format (≠ FR-166), and product-scoring recommendations (≠ FR-042 wardrobe slots) |
| zishandev frontend `lib/api.ts`, `hooks/useApi.ts` | 736648c | Pattern reusable for the few FastAPI calls; re-type against new endpoints |
| `supabase/migrations/001–008` | repo | Baseline only; superseded by the migration plan |

## Phases

| Phase | Scope | Key requirements | Exit criteria |
|---|---|---|---|
| 4.0 Env | local Supabase via Docker (**needs user OK**), `.env.example` with names only, compose port fix, remove Firebase/Gemini deps | — | `supabase start` OK; app boots against local |
| 4.1 DB foundation | M-01..M-05, M-09, M-10, M-11 in local DB; pgTAP RLS suite | FR-012, NFR-017/029, BR-006/007 | all RLS tests green |
| 4.2 Auth | signup with role + store application, verification, login via FastAPI lockout, idle timeout, role routing + guards, admin script, change-password | FR-001..013, 149..153, 172, 173, 177 | Auth test cases pass |
| 4.3 Admin | `/admin` list/filter/review/approve/reject, notifications | FR-154..168, 174 | state-machine tests pass |
| 4.4 Merchant inventory | product CRUD with per-size stock/variant price, archive, search, images | FR-100..118, 148, 169 | inventory tests pass |
| 4.5 Merchant dashboard/reports/settings/QR | summaries, low-stock, period filter, CSV (Could), settings + re-verify, QR generation (Could) | FR-093..099, 119..131, 139..147 | |
| 4.6 Customer | dashboard, wardrobe CRUD + images, catalog, stores, scanner (camera + manual), notifications, profile/settings | FR-014..032, 043..069, 077..092 | |
| 4.7 Outfits | M-07 seed rules + `suggest_outfits` | FR-033..042, 170, 175 | rule tests pass |
| 4.8 Orders | M-08, seed/import script, read-only views | FR-070..076, 132..138, 176 | |
| 4.9 Retention & NFR | M-12 cron, backups, k6, axe, docs/user guides | NFR-*, OR-007..010, SRS 2.6 | test plan exit |
| 5 (separate) | VTON inference service | literature review | see ai-vton-integration-plan.md |

## Implementation checklist (Phase 4 entry conditions)
- [ ] User approves this plan and the migration exceptions E-1, E-2, E-3
- [ ] User approves the local Supabase Docker setup (or provides a separate test project)
- [ ] Read-only production schema dump obtained (connector/CLI) and diffed against the repo migrations
- [ ] Client answers for G-2 (colour rule), G-5 (wardrobe mandatory fields), G-7 (inventory before approval), G-10 (order source), G-12 (rule storage), G-17 (order notification recipient)
- [ ] Seed data for categories and outfit rules agreed
