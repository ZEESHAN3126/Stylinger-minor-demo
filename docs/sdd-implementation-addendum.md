# SDD v1.3: Implementation Addendum (Supabase realisation)

This addendum binds the technology-neutral SDD to the chosen stack. It adds no requirements. Where it makes a choice the SDD left open, it cites the gap.

## A1. Authentication (SDD §6.3 AccountService; SD-1; AD-1/2/4)
| SDD element | Realisation |
|---|---|
| register | `supabase.auth.signUp` (metadata: first/last name, role customer/merchant) → `handle_new_user` whitelists role → merchant calls `register_store()` after first login, or the store details ride in metadata and a trigger creates the application on e-mail confirmation (FR-172) |
| verifyEmail | Supabase e-mail confirmation (`enable_confirmations=true`); SMTP = Supabase default for the demo (rate-limited) or a custom SMTP (TBD-022) |
| login + lockout | FastAPI `/auth/login` → GoTrue password grant; `profiles.failed_login_count/locked_until` |
| logout | `supabase.auth.signOut()` |
| recoverAccount | `resetPasswordForEmail`, OTP expiry 1800 s, single-use (GoTrue) |
| enforceSessionTimeout | client idle timer 30 min + JWT expiry ≤ 1800 s |
| changeTemporaryPassword | `auth.updateUser({password})` then `complete_password_change()` RPC clears the flag |
| PasswordResetToken entity | GoTrue internal tokens; nothing stored by the app (G-16 resolved: GoTrue stores hashed tokens) |

## A2. Schema mapping
See `schema.md` (entity → column map) and `supabase-schema-reconciliation.md`. Derivations D-1 (1 store per merchant → `UNIQUE(merchant_user_id)`), D-3 (status on the store row), D-4 (FR-172 as a query condition in the admin view), D-6 (GoTrue), D-8 (archived product scan → "not available"), D-9 (low-stock trigger) and D-10 (per-recipient rows) are adopted as written.

## A3. Storage
Buckets, paths and limits per `schema.md`. The `image_ref` attributes store the object path, not a URL; the client builds a public URL (products/logos) or a signed URL (wardrobe, TTL 1 h). Invalid or missing images render a placeholder (SRS 3.3.3).

## A4. Authorisation (SDD §2.2 enforcement design)
"Role check → ownership check" from every SDD sequence diagram is realised as an RLS policy (row ownership via `auth.uid()` and `app_private.my_store_id()`) plus RPC preconditions (role checks raise SQLSTATE 42501). The client maps that to a generic "not permitted" message (NFR-030). The admin restrictions in FR-165 are realised as the *absence* of admin policies on wardrobe/product/report tables. Full matrix in `supabase-migration-plan.md` §M-10.

## A5. Services → code
| SDD service | Realisation |
|---|---|
| AccountService | Supabase Auth + FastAPI `/auth/*` + profiles RLS |
| WardrobeService | direct table access under RLS |
| OutfitSuggestionService | `rpc('suggest_outfits', {p_label})`, transient |
| CatalogService | `catalog_search`, `catalog_product`, `list_visible_stores` |
| QRCodeService | `resolve_qr`; product code generation in the client (`qrcode` lib) for FR-147 |
| StoreService / StoreApprovalService | `register_store`, `resubmit_store`, `approve_store`, `reject_store` + triggers |
| InventoryService | tables under RLS + low-stock trigger |
| OrderService / OrderDataSource | read-only tables; source = service-role import script (G-10) |
| ReportingService | SQL views + FastAPI `/reports` for period filter and CSV |
| NotificationService | `app_private.notify` called by triggers; `is_read` update by the owner |
| EmailDeliveryService | GoTrue SMTP |

## A6. FastAPI
Kept small: `/api/v1/health`, `/auth/login`, `/reports/*`, `/reports/*.csv`. It verifies the Supabase JWT (JWKS or JWT secret), loads the role from `profiles`, and enforces ownership before calling Postgres. It uses the user's JWT for data access (so RLS still applies); the service role is used only for the lockout counters. Firebase-admin and Gemini are removed.

## A7. Migrations
Additive migrations M-01..M-13 (`supabase-migration-plan.md`), applied to local or test only, each with a down script. The production baseline is a read-only schema dump. Promotion is a separate approval.

## A8. Testing
`test-plan.md`: pgTAP for constraints and RLS, Vitest for validators and the outfit engine port, Playwright + axe for flows, pytest for FastAPI, k6 for NFR-008.

## A9. Deployment
Frontend: static/SSR build on Vercel or Netlify (`VITE_*` env only). FastAPI: Docker on Render/Railway/Fly (secrets in platform env). Supabase: a test project for the demo. HTTPS everywhere (CI-001). Backups: nightly `pg_dump` job, 30-day retention (NFR-028; the Free plan has no managed equivalent). Maintenance window Sunday 02:00–04:00 IST (NFR-041).
