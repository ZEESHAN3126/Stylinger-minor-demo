# Architecture

## Components

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | React 19, TypeScript, TanStack Start (Router + Query), Vite, Tailwind, shadcn/ui | All screens for the three roles; talks to Supabase with the user's JWT and to FastAPI for sign-in |
| Backend | Python 3.12, FastAPI | `POST /api/v1/auth/login` (lockout FR-150, generic message FR-007, e-mail check FR-149), `GET /api/v1/me`, `GET /api/v1/health`, Swagger at `/api/docs` |
| Database | Supabase Postgres 17 | Tables, constraints, triggers, RPCs, Row Level Security, pg_cron retention jobs |
| Auth | Supabase Auth (GoTrue) | Sign-up with role metadata, e-mail confirmation, password policy, recovery |
| Storage | Supabase Storage | `product-images`, `store-logos` (public read), `wardrobe-images` (private); JPEG/PNG ≤ 2 MB; path ownership |

## Request flow

```
Sign-in:   browser ─POST /api/v1/auth/login─► FastAPI ─► auth_login_status (service role)
                                                     ─► GoTrue password grant
                                                     ─► auth_record_login_success / _failure
           browser ◄─ access + refresh token ── setSession() in supabase-js

Data:      browser ─supabase-js (user JWT)─► PostgREST ─► RLS policies / SECURITY DEFINER RPCs
Uploads:   browser ─supabase-js (user JWT)─► Storage   ─► bucket limits + path-scoped policies
```

## Security model (database-enforced)

- **Roles** `customer | merchant | admin` live in `profiles.role`. Sign-up accepts only customer or
  merchant from metadata; a guard trigger rejects any change of role, e-mail or lockout fields by an
  end user. Administrators are created by `backend/scripts/create_admin.py` (FR-177).
- **Private helpers** live in the non-exposed schema `app_private`; every `SECURITY DEFINER` function pins
  `search_path` and none is executable by `anon` (asserted by migration 024 and pgTAP).
- **RLS** on every table, policies `TO authenticated` only:
  - customer: own profile, own wardrobe, own orders, own notifications; VERIFIED stores; catalog via RPC
  - merchant: own store (one per merchant), own products/sizes/images (writes via RPCs), own store orders
  - administrator: store applications of e-mail-verified merchants, own notifications — nothing else
  - legacy/out-of-scope tables: no policies (deny)
- **Store workflow** (FR-168): PENDING→VERIFIED/REJECTED (admin), REJECTED→PENDING (resubmit),
  VERIFIED→PENDING (name/address/area/city change, FR-164). Enforced by trigger.
- **Products**: `UNIQUE(store_id, sku)`, price > 0 with ≤ 2 dp, per-size integer stock ≥ 0, optional
  variant price, derived total (view), ≥ 1 size per active product, archive → purge after 90 days.
- **Orders** are read-only for every app role; order lines keep a write-once snapshot (FR-176).
- **Catalog RPCs** return ACTIVE products of VERIFIED stores with availability labels, never quantities.

## Migrations

| Range | Content |
|---|---|
| 001–008 | Original Stylinger schema (23 tables, enums, helpers, legacy RLS, buckets) |
| 009 | Baseline parity: platform `rls_auto_enable` event trigger |
| 010–011 | Private helpers; notifications with type and server-side creation |
| 012–016 | Profiles/roles, stores workflow, products, product sizes, wardrobe |
| 017–018 | Rule-based outfit suggestions (transient); read-only orders with snapshots |
| 019–020 | RLS rewrite and grants; Storage limits and policies |
| 021–024 | Retention jobs, catalog RPCs, reference seed, function-privilege hardening |

Each of 009–024 has a down script in `supabase/rollback/`; applying all of them restores the 001–008
schema exactly (verified by schema fingerprint).

## Open design assumptions (SDD gaps awaiting the client)

G-2 colour compatibility rule · G-5 wardrobe mandatory fields (name + category) · G-7 pending merchants
may prepare inventory · G-10 orders arrive from a service-role import · G-12 outfit rules stored as
seeded rows · G-14 shared category names · G-17 order-status notifications go to the customer ·
SRS Appendix B absent: categories and outfit rules are placeholders.
