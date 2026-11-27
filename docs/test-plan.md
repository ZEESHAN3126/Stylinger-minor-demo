# Test Plan: derived from SRS v1.3

Acceptance rule (OR-015): every **Must** FR needs ≥1 passing test or review. Should/Could items are tested when implemented, otherwise reported as deferred. Test IDs are referenced from `requirement-implementation-matrix.md` once implemented.

## Levels and tools
| Level | Tool | Runs against |
|---|---|---|
| DB constraints & RLS | pgTAP (`supabase test db`) + a Vitest suite using real JWTs for 5 personas | local Supabase |
| Unit | Vitest (zod validators, price/availability formatting, QR parser) ; pytest (FastAPI) | CI |
| E2E | Playwright (+ @axe-core/playwright) | local stack |
| Performance | k6: 100 VUs, 10k products, 5k users, p95 page < 3 s, search < 2 s | test project or local |
| Review | checklist for doc/process requirements (OR-*, NFR-041, 043–047) | — |

Personas: `anon`, `cust_a`, `cust_b`, `merch_a` (VERIFIED store), `merch_b` (PENDING store), `merch_c` (REJECTED), `admin` (must_change_password=false), `admin_new` (true).

## RLS / security (run first; gate for Phase 4.1)
| ID | Case | Expected | Req |
|---|---|---|---|
| SEC-01 | cust_a `update profiles set role='admin' where id=self` | error 42501, role unchanged | FR-012, NFR-017 |
| SEC-02 | signUp with metadata role='admin' | profile role = customer | FR-012, FR-177 |
| SEC-03 | merch_a updates own role to customer | rejected | FR-012 |
| SEC-04 | cust_a selects cust_b wardrobe_items | 0 rows | FR-031, NFR-018 |
| SEC-05 | admin selects wardrobe_items / products / product_sizes | 0 rows | FR-165 |
| SEC-06 | merch_b inserts product with store_id = merch_a store | rejected | FR-118, BR-003 |
| SEC-07 | merch_b uploads to `product-images/{merch_a_store}/…` | rejected | NFR-022 |
| SEC-08 | cust_a catalog_search | only VERIFIED-store ACTIVE products; no stock_quantity field | FR-050, FR-160 |
| SEC-09 | anon/cust select stores directly | only VERIFIED rows (cust); none (anon) | FR-160 |
| SEC-10 | any app role inserts/updates orders, order_items | rejected | FR-070, FR-132 |
| SEC-11 | cust_a reads cust_b notifications; admin reads others' notifications | 0 rows | FR-078, FR-082 |
| SEC-12 | user inserts a notification | rejected | BR-015 |
| SEC-13 | security advisor (`get_advisors`) | no ERROR-level findings | NFR-029 |
| SEC-14 | upload 2.5 MB PNG / a GIF | rejected | SRS 3.3.3 |
| SEC-15 | error responses contain no SQL/stack/secret text | pass | CI-006, NFR-024 |

## Auth (FR-001..013, 149..153, 172, 173, 177)
| ID | Case | Expected |
|---|---|---|
| AUTH-01 | register with each missing field | message names the field (FR-003, FR-011, UI-005) |
| AUTH-02 | passwords `Abc12345` (no special), `abc!2345` (no upper), `Ab!1` (short), password = e-mail | rejected with the rule (FR-004) |
| AUTH-03 | role options at registration | Customer, Merchant only (FR-012) |
| AUTH-04 | login before e-mail verification | rejected (FR-149) |
| AUTH-05 | wrong e-mail vs wrong password | identical message (FR-007) |
| AUTH-06 | 5 failures → 6th attempt with correct password | "temporarily locked"; after 15 min OK; counter resets on success (FR-150) |
| AUTH-07 | reset link used twice / after 31 min | rejected (FR-008) |
| AUTH-08 | idle 30 min, then navigate | redirected to /login (FR-151) |
| AUTH-09 | merchant registers | store PENDING, submitted_at set; not visible to admin until e-mail verified (FR-153, FR-172) |
| AUTH-10 | merch_b logs in | sees status page, store hidden from customers (FR-173) |
| AUTH-11 | admin_new logs in | forced password change (FR-177) |
| AUTH-12 | logout then back button | protected page not shown (FR-009, FR-010) |
| AUTH-13 | customer opens /merchant, /admin | redirected / denied (FR-010, UI-012) |

## Admin store approval (FR-154..168, 174)
ADM-01 list shows name, merchant, date, status; filter works (FR-155). ADM-02 approve PENDING → VERIFIED, store visible to customers (FR-157, FR-160). ADM-03 reject → REJECTED + merchant notification (FR-158, FR-161). ADM-04 admin attempts VERIFIED→REJECTED, REJECTED→VERIFIED → rejected (FR-168). ADM-05 merchant resubmits REJECTED → PENDING + admin notification (FR-162, FR-163). ADM-06 merch_a edits city of VERIFIED store → PENDING, hidden, merchant + admin notified (FR-164, FR-174, FR-163). ADM-07 edit description/phone/hours/tags/threshold → stays VERIFIED (FR-174). ADM-08 admin cannot edit store details (FR-165).

## Inventory (FR-100..118, 148, 169)
INV-01 create product without name/SKU/category/price/size → named errors (FR-112). INV-02 price 0, -1, 10.001 → rejected; 10.5 OK (FR-112, OR-002). INV-03 variant price 0 → rejected; null → uses base (FR-108, BR-018). INV-04 stock -1, 1.5, "abc" → rejected naming stock (FR-169). INV-05 total = sum of sizes; no editable total field (FR-148). INV-06 duplicate SKU same store → rejected; same SKU other store → OK (FR-106). INV-07 duplicate size in a product → rejected (BR-007). INV-08 archive asks confirmation; archived hidden from customers and active count (FR-104, NFR-014). INV-09 purge job deletes products archived >90 days; order lines unchanged (FR-104, FR-176). INV-10 stock at threshold → LOW_STOCK notification; threshold change in settings applied (FR-117, FR-084). INV-11 search by name/SKU and filter by category; "No products match" (FR-114, FR-115).

## Customer features
| ID | Case | Req |
|---|---|---|
| CUS-01 | dashboard counts per category; empty state | FR-016, FR-020 |
| CUS-02 | wardrobe empty message exact text | FR-029 |
| CUS-03 | add/edit/remove item (confirm), image JPEG ≤2 MB | FR-024..026, FR-030 |
| OUT-01 | label with all slots fillable → one suggestion per combination | FR-042 |
| OUT-02 | one slot unfillable → outfit not suggested | FR-175 |
| OUT-03 | nothing formable → exact FR-040 message | FR-040 |
| OUT-04 | colour-incompatible pair excluded (after G-2) | FR-042 |
| OUT-05 | suggestions not persisted (no writes; table counts unchanged) | FR-170 |
| OUT-06 | merchant/admin calls suggest_outfits → denied | SD-3 |
| CAT-01 | price shown as ₹ with 2 dp, effective price per size | FR-048, BR-005 |
| CAT-02 | size availability labels; no quantities in the network payload | FR-047, FR-050 |
| CAT-03 | search no hits → "No products found" | FR-052 |
| QR-01 | `STYLINGER:PRODUCT:<store>:<sku>` → product page | FR-059, FR-166 |
| QR-02 | `STYLINGER:STORE:<store>` → store page | FR-166 |
| QR-03 | malformed / unknown → "This code is not recognized" | FR-058 |
| QR-04 | PENDING store code → "store is not available" | FR-160 |
| QR-05 | camera denied → manual entry available | FR-060, FR-061 |
| QR-06 | scan never navigates to purchase | FR-171 |
| STO-01 | only VERIFIED stores; empty message | FR-063, FR-064, FR-067 |
| STO-02 | geolocation refused → list without distance | BR-011 (Could) |
| ORD-01 | customer sees own orders only; missing field → "Not available" | FR-071, FR-076 |
| ORD-02 | merchant sees own store orders only | FR-133, FR-137 |
| ORD-03 | statuses limited to the 5 SRS values | FR-075 |
| NOT-01 | type label on each notification; "No notifications"; mark read | FR-080, FR-081, FR-083 |
| PRO-01 | update profile names; invalid → reason shown | FR-087..092 |

## Merchant reports (FR-119..131)
REP-01 default period last 30 days, custom range (FR-130). REP-02 low-stock report lists sizes ≤ threshold (FR-122). REP-03 empty period message (FR-128). REP-04 values equal SQL ground truth (FR-127, NFR-058). REP-05 CSV export (Could, FR-131).

## Non-functional
NFR-P1 k6 scenario per NFR-008 (p95 < 3 s; search < 2 s). NFR-P2 loading indicator after 1 s (NFR-003). NFR-A1 axe: 0 serious/critical violations on all role screens (NFR-054). NFR-R1 360 px and 1920 px with no horizontal scroll (UI-010). NFR-B1 backup job runs, restore drill documented (NFR-028, OR-010). NFR-X1 XSS payload `<script>` in product name is stored/displayed inert (NFR-021). NFR-N1 each main function ≤ 3 navigation steps (NFR-031).

## Exit criteria
All SEC-* pass; all Must test cases pass; deferred Should/Could listed in `tracker.md`; the matrix has no Must row without a test ID.
