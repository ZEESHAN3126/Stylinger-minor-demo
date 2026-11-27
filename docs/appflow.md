# App Flow and Route Map (target)

Derived from SDD use cases C-01..C-26, M-01..M-24, A-01..A-11 and activity diagrams AD-1..AD-7.

## Auth & routing (AD-1, AD-2, AD-4, SD-1)
```
/register (name, email, password, role ∈ {Customer, Merchant}; merchant → store name/address/area/city [+ optional FR-143 fields])
   → Supabase signUp → /verify-email → (link) /auth/callback
/login → FastAPI /auth/login (lockout, generic error) → session
   ├─ must_change_password → /change-password (admin first login, FR-177)
   ├─ customer → /app
   ├─ merchant → store VERIFIED ? /merchant : /merchant/status (Pending/Rejected, edit + resubmit, FR-162/173)
   └─ admin → /admin
idle 30 min (no request) → signOut → /login (FR-151)
/forgot-password → e-mail link (30 min, single use) → /reset-password
```
Guards: `RequireRole(role)` on the `/app`, `/merchant`, `/admin` layouts. UX-only: RLS is the real enforcement.

## Customer (/app)
| Route | Use case | Data source |
|---|---|---|
| /app | C-06 dashboard: wardrobe counts by category, links | wardrobe_items aggregate |
| /app/wardrobe, /app/wardrobe/new, /app/wardrobe/$id | C-07..C-10 | wardrobe_items + wardrobe-images |
| /app/suggestions | C-11/C-12: pick ONE label → suggestions → detail | rpc suggest_outfits |
| /app/products, /app/products/$storeId/$sku | C-13..C-15 | rpc catalog_search / catalog_product |
| /app/scanner | C-16/C-17: camera permission → decode → resolve; manual entry | rpc resolve_qr |
| /app/stores, /app/stores/$id | C-18..C-20 (distance with consent, Could) | rpc list_visible_stores |
| /app/orders | C-21 (Should), read-only | orders/order_items |
| /app/notifications | C-22/C-23 | notifications |
| /app/profile, /app/settings | C-24..C-26 | profiles |

## Merchant (/merchant)
| Route | Use case |
|---|---|
| /merchant/status | M-07, M-09 (status, rejection reason, edit & resubmit) |
| /merchant | M-06 dashboard (active products, out-of-stock sizes, low-stock sizes) |
| /merchant/inventory, /products/new, /products/$id/edit | M-11..M-17 (per-size stock editor, archive confirm) |
| /merchant/analytics, /merchant/reports | M-18..M-21 (period default 30 days, CSV Could) |
| /merchant/orders | M-22 (Should) |
| /merchant/notifications | M-23/M-24 |
| /merchant/settings | M-08 (re-verification warning on name/address/area/city) |
| /merchant/qr | M-10 (Could) `STYLINGER:PRODUCT:<store_id>:<sku>` + printed text |

## Administrator (/admin)
| Route | Use case |
|---|---|
| /admin | A-05 list applications (store, merchant, submitted, status), filter by status |
| /admin/stores/$id | A-06..A-08 review, approve, reject (reason) |
| /admin/notifications | A-10/A-11 |

## Event → notification flow
| Event | Recipient | Type |
|---|---|---|
| application available (e-mail verified), resubmitted, re-verification | all admins | STORE_REGISTRATION |
| store rejected / Verified→Pending | merchant | STORE_REGISTRATION |
| size stock ≤ threshold | merchant | LOW_STOCK |
| order status change | customer (proposal, G-17) | ORDER_STATUS |
| password changed / account locked | user | ACCOUNT_EVENT |
