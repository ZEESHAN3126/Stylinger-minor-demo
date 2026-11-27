# Project Rules: minor-supabase branch

## Scope
1. The SRS v1.3 is the functional authority and the SDD v1.3 is the design authority. Nothing is built that they don't specify. Gaps go to the SDD G-list and get client confirmation; don't invent behaviour.
2. Out of scope: payments, checkout, order placement, shipping, returns, cancellation, map navigation, external/AI recommendations. The VTON service is a separate research track, never wired into SRS features without a change request (OR-019).
3. No Firebase/Firestore in this branch: no SDK, no env vars, no code. Don't merge `zishandev`.

## Database safety
4. **Production Supabase is read-only to this work.** No `db push`, `migration up`, DDL, policy, Auth or Storage change. Everything is tested in local Docker or a separate test project first.
5. Migrations are non-destructive (no drop/rename/type change of existing data). Constraint or policy replacements need named sign-off (E-1..E-3).
6. Every table has RLS enabled. Every `SECURITY DEFINER` function has `SET search_path = ''` and revoked public execute.
7. Users can never change `role`. Admins are created only by the operator script.
8. Customers never receive exact stock quantities, unverified stores or archived products.
9. Inspection queries return aggregate counts only: no PII, no secrets in logs, docs or chat.

## Secrets & git
10. `.env*` files are never committed or copied between workspaces. Only `.env.example` with names.
11. The service-role key lives only in the backend container and operator scripts.
12. No `reset --hard`, `clean`, `stash`, force-checkout, branch deletion or force-push. Preserve `stylinger-redesign`, `3d-stylinger`, `zishandev`. Commits/pushes only when the user asks.
13. The reference docx files in `docs/reference/` are copies; the originals in `E:\LLP downloads` are never edited.

## Code
14. Validation happens in three layers: zod in the UI (messages name the field, UI-005), FastAPI/pydantic, and Postgres constraints.
15. Money is `numeric(…,2)`, displayed as `₹` with 2 dp (BR-005). Stock is `int ≥ 0`.
16. Outfit suggestions are computed per request and never stored (FR-170).
17. Every Must requirement gets at least one test ID in `test-plan.md` before it's marked IMPLEMENTED.
