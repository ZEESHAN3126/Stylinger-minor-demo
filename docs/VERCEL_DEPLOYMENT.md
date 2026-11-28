# Deployment: one Vercel project, one URL, hosted Supabase demo database

Current deployment: **https://www.stylinger.in** (apex `stylinger.in` redirects to it) and https://stylinger-minor-demo.vercel.app; production branch `main`, previews from other branches. Custom domains are added under Project → Settings → Domains; add each host's `/auth/callback` and `/reset-password` to Supabase Auth redirect URLs.

Target: **GitHub repository → one Vercel project (Vercel Services) → one deployment → one domain.**
`/api/*` is served by FastAPI (`backend/`), everything else by the TanStack Start app (`frontend/`).

> Never point this deployment at a production Supabase project. Use a separate demo project.

## 1. Hosted Supabase demo project

1. In the Supabase dashboard create a **new project** (e.g. `Stylinger-Minor-Demo`), region close to
   the users (e.g. Mumbai). Free plan is enough; note that a Free organisation allows two active projects.
2. Note the **project ref** (Settings → General) and keep the **database password** private.
3. Apply the migrations from this repository (local machine, Supabase CLI 2.x):

   ```bash
   supabase login                                  # opens the browser; token stays on your machine
   supabase link --project-ref <DEMO_REF>          # writes supabase/.temp/project-ref (git-ignored)
   cat supabase/.temp/project-ref                  # must print <DEMO_REF> — check before pushing!
   supabase db push                                # applies 001–024 to the DEMO project only
   supabase migration list                         # local and remote columns must both show 001–024
   ```

   Migration 025 grants `service_role` its table/function privileges explicitly: newer hosted projects no
   longer add them by default (the local stack does), and the operator scripts need them.
   Migration 021 creates `pg_cron`; if the push reports it unavailable, enable *pg_cron* under
   Database → Extensions and run `supabase db push` again.
4. **Auth** (Authentication → Sign In / Providers → Email, and URL Configuration). These were pushed with
   `supabase config push --workdir <temp-copy>` from a temporary copy of `config.toml` containing the hosted
   Site URL and redirect URLs, after reviewing the diff and keeping hosted defaults for non-SRS settings:
   - Confirm email: **on** (FR-149)
   - Minimum password length **8**, required characters: lowercase, uppercase, digits, symbols (FR-004)
   - Email OTP expiration: **1800** seconds (FR-008)
   - Site URL: `https://<your-vercel-domain>`
   - Redirect URLs: `https://<your-vercel-domain>/auth/callback`, `https://*-<team>.vercel.app/auth/callback` (previews)
   - The default Supabase mailer only delivers to organisation members and is rate-limited: configure custom
     SMTP before letting the public register (demo accounts are created pre-confirmed by `seed_demo.py`).
5. **Storage**: migrations 008/020 create the buckets and limits. Verify in Storage that
   `product-images`, `store-logos` (public) and `wardrobe-images` (private) exist with 2 MB, JPEG/PNG.
6. **Demo data** (from the repository root, with the demo project's values in `backend/.env.local`):

   ```bash
   DEMO_PASSWORD='<strong password>' python backend/scripts/seed_demo.py --project-ref <DEMO_REF>
   ```

   Creates `demo-customer@example.com`, `demo-merchant@example.com` (store VERIFIED, 3 products) and
   `demo-admin@example.com`. Share the password with the judges out of band — never commit it.
7. Optional administrator with a temporary password (FR-177): `python backend/scripts/create_admin.py <email> --allow-remote`.

## 2. Vercel project (Services)

1. Vercel → **Add New → Project → Import** the GitHub repository. Keep the **Root Directory at the
   repository root** (where `vercel.json` is).
2. **Framework Preset: Services** (Settings → Build & Deployment → Framework Preset). It can also be set
   with the CLI: `vercel api /v9/projects/<project> -X PATCH -F framework=services`. The explicit service
   frameworks are required: without them Vercel stops with `MULTIPLE_FRAMEWORKS_SERVICE` (TanStack Start,
   Nitro and Node are all detected in `frontend/`).
3. Configuration in this repository (`vercel.json`):

   ```json
   {
     "services": {
       "frontend": { "root": "frontend/", "framework": "tanstack-start" },
       "backend":  { "root": "backend/", "framework": "fastapi", "entrypoint": "main:app" }
     },
     "rewrites": [
       { "source": "/api/(.*)", "destination": { "service": "backend" } },
       { "source": "/(.*)",     "destination": { "service": "frontend" } }
     ]
   }
   ```

   | Service | Root | Build / runtime | Entrypoint |
   |---|---|---|---|
   | frontend | `frontend/` | `vite build`; Nitro detects Vercel and emits Build Output API v3 (Node.js function `__server` + static assets) | TanStack Start server entry |
   | backend | `backend/` | Python 3.12 (`.python-version`), `requirements.txt` | `main:app` (FastAPI) |

   Vercel passes the original path to the backend (`/api/v1/health` arrives as `/api/v1/health`),
   which is why every FastAPI route and the docs live under `/api`.
4. **Environment variables** (Project → Settings → Environment Variables; set for Preview and Production):

   | Name | Used by | Value |
   |---|---|---|
   | `VITE_SUPABASE_URL` | frontend (build time, public) | `https://<DEMO_REF>.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | frontend (build time, public) | demo project's anon / publishable key |
   | `VITE_API_BASE_URL` | frontend | **leave unset** → same origin (`/api/...`) |
   | `SUPABASE_URL` | backend | `https://<DEMO_REF>.supabase.co` |
   | `SUPABASE_ANON_KEY` | backend | demo anon / publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | backend only (secret) | demo service-role / secret key — lockout bookkeeping |
   | `CORS_ORIGINS` | backend, optional | not needed for same-origin requests |

   Use the project's **legacy JWT** `anon` and `service_role` keys (Settings → API Keys → Legacy): the backend
   sends the service key as a Bearer token, which must be a JWT. The `sb_publishable` key also works in the
   browser but was not used for the verified deployment.
   The backend does not need a JWT secret: it validates access tokens by calling Supabase Auth.
   Never put the service-role key in a `VITE_*` variable.
5. Deploy a **Preview** first: push to a non-production branch (here `preview`); the production branch is
   `main`. Build from Git rather than `vercel deploy` from a working copy, so that git-ignored files
   (local `.env.local`, private notes) are never uploaded.
6. **Deployment Protection**: new Vercel projects protect all `*.vercel.app` URLs with Vercel
   Authentication. For a public demo either set Settings → Deployment Protection → Vercel Authentication to
   *Only Preview Deployments* (production URL public) or add a custom domain. Automated checks of protected
   previews use `vercel curl` / the automation-bypass header.

## 3. Preview verification (on the shared preview URL)

| # | Check | How |
|---|---|---|
| 1 | Homepage loads | open `/` |
| 2 | API health | `GET /api/v1/health` → `{"status":"ok"}` |
| 3 | Swagger | open `/api/docs` |
| 4 | Customer / merchant / administrator sign-in | `/login` with the demo accounts; network tab shows `POST /api/v1/auth/login` on the same domain |
| 5 | Lockout | 5 wrong passwords on a throwaway account → "temporarily locked" |
| 6 | Auth redirect | register a new account, open the confirmation e-mail, link returns to `/auth/callback` on the Vercel domain |
| 7 | Product creation / stock | merchant adds a product with sizes; ± stock persists after reload |
| 8 | Approval | new merchant registers a store; admin approves it; it appears in the customer catalogue |
| 9 | Catalogue | customer sees only VERIFIED-store products, availability labels, no quantities |
| 10 | Wardrobe / suggestions | add items; "Casual" returns outfits; "Winter" without outerwear shows the FR-040 message |
| 11 | Logout / protected routes | sign out, open `/merchant` → redirected to `/login`; admin opening `/merchant` → `/admin` |

## 4. Production promotion

Only after every preview check passes: Vercel → Deployments → the verified preview → **Promote to
Production**. Then update Supabase Auth **Site URL** and **Redirect URLs** to the production domain and
repeat checks 1–4 on the production URL.

## Troubleshooting

- `/api/*` returns the frontend's 404 page → the rewrite order is wrong or Services are not enabled.
- Sign-in says "temporarily unavailable" → backend env vars missing (`SUPABASE_URL`, keys).
- Frontend shows "Supabase environment variables are missing" → `VITE_*` vars were not set before the build; redeploy.
- Confirmation link opens localhost → Supabase Auth Site URL / Redirect URLs not updated.
