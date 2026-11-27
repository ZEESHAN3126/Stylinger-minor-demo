# Requirement Implementation Matrix: SRS v1.3

Updated 2026-11-28 after Phases 4.1–4.2 (Supabase migrations 009–024, app integration). All evidence is from the **local** Supabase stack; the hosted demo is tracked in `docs/PROJECT_STATUS.md`.

**Evidence rule:** IMPLEMENTED needs real persistence, server-side authorisation and recorded evidence — an automated test (pgTAP `supabase/tests/0*.sql`, HTTP smoke `supabase/tests/http/local_api_smoke.py`, backend pytest `backend/tests`) or the recorded local browser walk-through. NOT VERIFIED = code exists but no evidence; NOT MET = behaviour missing; PARTIAL = part of the requirement; DEFERRED = Could item not done; PROCESS / CLIENT = review, process or client activity.

## Summary (functional requirements)

| Priority | Status | Count |
|---|---|---|
| Could | DEFERRED | 3 |
| Could | IMPLEMENTED | 1 |
| Could | NOT VERIFIED | 1 |
| Could | PARTIAL | 2 |
| Must | IMPLEMENTED | 125 |
| Must | NOT MET | 2 |
| Must | NOT VERIFIED | 30 |
| Must | PARTIAL | 6 |
| Should | IMPLEMENTED | 6 |
| Should | NOT VERIFIED | 1 |

## Summary (all requirement rows)

| Status | Count |
|---|---|
| DEFERRED | 4 |
| IMPLEMENTED | 174 |
| NOT MET | 2 |
| NOT STARTED | 10 |
| NOT VERIFIED | 76 |
| PARTIAL | 14 |
| PROCESS / CLIENT | 15 |

## Full matrix

| ID | Priority | Requirement (abridged) | Status | Evidence (2026-11-28, local stack) |
|---|---|---|---|---|
| UI-001 | Must | The system shall provide navigation to every function available to the current user's role. | IMPLEMENTED | role-specific navigation and areas; local browser E2E 2026-11-28 |
| UI-002 | Must | The system shall use consistent labels, icons, terminology, and layout patterns. | NOT VERIFIED | no recorded evidence yet |
| UI-003 | Must | Forms shall identify their input fields clearly. | NOT VERIFIED | labelled fields, required marked with *, field-named errors — not yet tested |
| UI-004 | Must | Required fields shall be distinguishable from optional fields. | NOT VERIFIED | labelled fields, required marked with *, field-named errors — not yet tested |
| UI-005 | Must | The system shall display a validation message that names the field and the rule it breaks when user input i… | NOT VERIFIED | labelled fields, required marked with *, field-named errors — not yet tested |
| UI-006 | Must | The system shall display confirmation or success feedback when an operation is completed successfully. | NOT VERIFIED | no recorded evidence yet |
| UI-007 | Must | The system shall display a message stating which information is unavailable when requested information cann… | NOT VERIFIED | no recorded evidence yet |
| UI-008 | Must | The system shall display an error message that names the operation that failed and offers a retry when an o… | NOT VERIFIED | no recorded evidence yet |
| UI-009 | Must | Product listings shall present product information consistently. | NOT VERIFIED | no recorded evidence yet |
| UI-010 | Must | The interface shall display without horizontal scrolling at screen widths from 360 px to 1920 px. | PARTIAL | mobile nav row added; 360 px not measured |
| UI-011 | Must | Every interactive element shall have a visible text label or an equivalent text alternative. | PARTIAL | aria-labels on icon buttons; no automated audit |
| UI-012 | Must | The system shall distinguish customer functions, merchant functions, and administrator functions. | IMPLEMENTED | role-specific navigation and areas; local browser E2E 2026-11-28 |
| CI-001 | Must | Data transmitted over public networks shall use HTTPS (TLS 1.2 or later). | PARTIAL | Supabase + Vercel are HTTPS; local dev is HTTP |
| CI-002 | Must | Communication between system components shall follow the agreed interface specifications. | NOT VERIFIED | no recorded evidence yet |
| CI-003 | Must | Requests and responses shall use documented data formats. | NOT VERIFIED | no recorded evidence yet |
| CI-004 | Must | The system shall report a failed communication attempt to the user and shall let the user retry. | NOT VERIFIED | no recorded evidence yet |
| CI-005 | Must | The system shall display a message stating that the operation could not be completed because of a communica… | NOT VERIFIED | no recorded evidence yet |
| CI-006 | Must | The system shall not expose confidential information through user-facing error messages. | IMPLEMENTED | pytest: 422 without input echo; HTTP smoke SEC-15 |
| CI-007 | Must | External-service timeouts and unavailable services shall be handled according to the approved error-handlin… | NOT VERIFIED | no recorded evidence yet |
| CI-008 | Must | Communication and integration requirements shall be documented for each external service listed in Section … | NOT VERIFIED | no recorded evidence yet |
| FR-001 | Must | The system shall provide a registration interface for new users. | IMPLEMENTED | register.tsx / login.tsx on Supabase Auth; local browser E2E 2026-11-28; HTTP smoke signup |
| FR-002 | Must | The system shall collect the registration information: full name, e-mail address, password, and role (Custo… | IMPLEMENTED | name, e-mail, password, role (Customer/Merchant) sent as signup metadata; local browser E2E 2026-11-28; pgTAP 02 (role allow-list) |
| FR-003 | Must | The system shall validate mandatory registration fields. | IMPLEMENTED | client checks + GoTrue/DB validation; local browser E2E 2026-11-28 (field-named errors) |
| FR-004 | Must | The system shall validate passwords against this policy: at least 8 characters, containing at least one upp… | IMPLEMENTED | client policy (lib/api.ts passwordProblem) + Supabase Auth min 8 + lower/upper/digit/symbol in config.toml; local browser E2E 2026-11-28 AUTH-02 |
| FR-005 | Must | The system shall provide a login interface for registered users. | IMPLEMENTED | register.tsx / login.tsx on Supabase Auth; local browser E2E 2026-11-28; HTTP smoke signup |
| FR-006 | Must | The system shall validate submitted authentication information. | IMPLEMENTED | FastAPI /api/v1/auth/login; pytest: same message for unknown e-mail and wrong password |
| FR-007 | Must | The system shall display a message that login failed, without stating whether the e-mail address or the pas… | IMPLEMENTED | FastAPI /api/v1/auth/login; pytest: same message for unknown e-mail and wrong password |
| FR-008 | Must | The system shall provide an account-recovery process in which a single-use reset link is e-mailed to the re… | NOT VERIFIED | forgot/reset-password pages + OTP expiry 1800 s configured; recovery flow not tested end to end |
| FR-009 | Must | The system shall allow authenticated users to sign out. | IMPLEMENTED | DashShell sign-out calls supabase.auth.signOut; local browser E2E 2026-11-28 AUTH-12 |
| FR-010 | Must | The system shall restrict protected functions to authenticated and authorized users. | IMPLEMENTED | RoleGuard + RLS; pgTAP 01–06; local browser E2E 2026-11-28 AUTH-13 |
| FR-011 | Must | The system shall display a message that names each field that failed validation or states the reason regist… | IMPLEMENTED | client checks + GoTrue/DB validation; local browser E2E 2026-11-28 (field-named errors) |
| FR-012 | Must | The system shall assign the role selected at registration (Customer or Merchant), shall not allow users to … | IMPLEMENTED | pgTAP 02 SEC-01/02/03 (role immutable, admin metadata ignored); HTTP smoke; pytest |
| FR-177 | Must | Administrator accounts shall be created only by the hosting and support team, outside the registration and … | IMPLEMENTED | scripts/create_admin.py (operator only) + must_change_password; pgTAP 02; local browser E2E 2026-11-28 AUTH-11 |
| FR-013 | Must | The system shall prevent unauthorized access to another user's protected information. | IMPLEMENTED | RoleGuard + RLS; pgTAP 01–06; local browser E2E 2026-11-28 AUTH-13 |
| FR-149 | Must | The system shall require e-mail verification before a new account can log in. E-mail verification confirms … | IMPLEMENTED | enable_confirmations=true (local config); pytest unverified → 403; local browser E2E 2026-11-28 AUTH-04 |
| FR-150 | Must | The system shall temporarily lock an account for 15 minutes after 5 consecutive failed login attempts. The … | IMPLEMENTED | profiles lockout columns + FastAPI proxy; pytest: 5th failure locks, correct password then rejected; pgTAP 02 |
| FR-151 | Must | The system shall end a session after 30 minutes without any request from the user to the system, redirect t… | NOT VERIFIED | 30-minute idle sign-out in auth-context.tsx; not tested (needs a timed browser test) |
| FR-152 | Must | The system shall treat merchant registration as two separate checks. (1) E-mail verification confirms that … | IMPLEMENTED | e-mail verification and store approval are separate; pgTAP 03 (approve blocked until e-mail verified) |
| FR-153 | Must | When a merchant registers, the system shall create a store registration application from the submitted stor… | PARTIAL | store application created by register_store() after the merchant's first sign-in (not in the signup form); pgTAP 03; local browser E2E 2026-11-28 |
| FR-172 | Must | The system shall make a store registration application available for the Administrator's review only after … | IMPLEMENTED | pgTAP 03 (admin list/approval only for verified e-mails; admin notified on confirmation) |
| FR-173 | Must | The system shall let a merchant whose store is Pending or Rejected sign in after e-mail verification and vi… | IMPLEMENTED | merchant dashboard/settings show status; local browser E2E 2026-11-28 |
| FR-014 | Must | The system shall provide an authenticated customer with a dashboard. | IMPLEMENTED | app.index.tsx + customer nav; local browser E2E 2026-11-28 |
| FR-015 | Must | The dashboard shall provide navigation to the available customer features. | IMPLEMENTED | app.index.tsx + customer nav; local browser E2E 2026-11-28 |
| FR-016 | Must | The dashboard shall display a summary of the customer's wardrobe (the number of items in each category) whe… | IMPLEMENTED | wardrobe counts per category + empty text; local browser E2E 2026-11-28 |
| FR-017 | Must | The dashboard shall provide access to outfit suggestions. | IMPLEMENTED | app.index.tsx + customer nav; local browser E2E 2026-11-28 |
| FR-018 | Must | The dashboard shall provide access to wardrobe management and fashion discovery. | IMPLEMENTED | app.index.tsx + customer nav; local browser E2E 2026-11-28 |
| FR-019 | Must | The dashboard shall provide access to notifications and profile settings. | IMPLEMENTED | app.index.tsx + customer nav; local browser E2E 2026-11-28 |
| FR-020 | Must | The system shall display an empty-state message when no summary information is available. | IMPLEMENTED | wardrobe counts per category + empty text; local browser E2E 2026-11-28 |
| FR-021 | Must | The system shall not display information that the current user is not authorized to access. | IMPLEMENTED | RLS; pgTAP 01–06 |
| FR-022 | Must | The system shall provide a wardrobe listing interface. | IMPLEMENTED | app.wardrobe.tsx on wardrobe_items; local browser E2E 2026-11-28; pgTAP 05 |
| FR-023 | Must | The system shall allow customers to view the details of available wardrobe items. | IMPLEMENTED | app.wardrobe.tsx on wardrobe_items; local browser E2E 2026-11-28; pgTAP 05 |
| FR-024 | Should | The system should allow customers to add wardrobe items, with an optional image upload. | IMPLEMENTED | add/edit/remove (confirm dialog); pgTAP 05; local browser E2E 2026-11-28 (add) |
| FR-025 | Should | The system should allow customers to update wardrobe item details. | IMPLEMENTED | add/edit/remove (confirm dialog); pgTAP 05; local browser E2E 2026-11-28 (add) |
| FR-026 | Should | The system should allow customers to remove wardrobe items after a confirmation prompt. | IMPLEMENTED | add/edit/remove (confirm dialog); pgTAP 05; local browser E2E 2026-11-28 (add) |
| FR-027 | Must | The system shall support categorization of wardrobe items. | IMPLEMENTED | app.wardrobe.tsx on wardrobe_items; local browser E2E 2026-11-28; pgTAP 05 |
| FR-028 | Must | The system shall display available attributes such as item name, category, color, size, and image. | IMPLEMENTED | app.wardrobe.tsx on wardrobe_items; local browser E2E 2026-11-28; pgTAP 05 |
| FR-029 | Must | The system shall display the message "Your wardrobe is empty" when the wardrobe contains no items. | IMPLEMENTED | "Your wardrobe is empty"; local browser E2E 2026-11-28 CUS-02 |
| FR-030 | Must | The system shall validate mandatory information before saving a wardrobe item. | IMPLEMENTED | name + category mandatory (assumption G-5); pgTAP 05; local browser E2E 2026-11-28 |
| FR-031 | Must | The system shall ensure that customers can access only the wardrobe information they are authorized to manage. | IMPLEMENTED | pgTAP 05 SEC-04/05; HTTP smoke (private wardrobe images) |
| FR-032 | Must | The system shall provide feedback when a wardrobe operation succeeds or fails. | NOT VERIFIED | success/error toasts; not systematically tested |
| FR-033 | Must | The system shall provide an outfit suggestions interface in which the customer selects one occasion or weat… | IMPLEMENTED | app.suggestions.tsx + suggest_outfits(); pgTAP 05; local browser E2E 2026-11-28 |
| FR-034 | Must | The system shall display available outfit suggestions. | IMPLEMENTED | app.suggestions.tsx + suggest_outfits(); pgTAP 05; local browser E2E 2026-11-28 |
| FR-035 | Must | The system shall display the name of each outfit suggestion. | IMPLEMENTED | app.suggestions.tsx + suggest_outfits(); pgTAP 05; local browser E2E 2026-11-28 |
| FR-036 | Must | The system shall display the clothing items associated with an outfit when those details are available. The… | IMPLEMENTED | app.suggestions.tsx + suggest_outfits(); pgTAP 05; local browser E2E 2026-11-28 |
| FR-037 | Must | The system shall display the occasion or weather label of each outfit suggestion. Every outfit has exactly … | IMPLEMENTED | app.suggestions.tsx + suggest_outfits(); pgTAP 05; local browser E2E 2026-11-28 |
| FR-038 | Could | The system may display a match score for an outfit, calculated as the number of matching rules (category sl… | IMPLEMENTED | match score = slots + colour + label (Could); pgTAP 05 |
| FR-039 | Must | The system shall allow customers to inspect the details of a selected outfit. | IMPLEMENTED | app.suggestions.tsx + suggest_outfits(); pgTAP 05; local browser E2E 2026-11-28 |
| FR-040 | Must | The system shall display the message "No outfit can be suggested from your current wardrobe. Add more items… | IMPLEMENTED | exact message shown; pgTAP 05 OUT-03; local browser E2E 2026-11-28 |
| FR-041 | Must | The system shall present each outfit suggestion with its name, its items, and its occasion or weather label. | IMPLEMENTED | app.suggestions.tsx + suggest_outfits(); pgTAP 05; local browser E2E 2026-11-28 |
| FR-042 | Must | The system shall generate outfit suggestions with a rule-based method: items in the customer's wardrobe are… | IMPLEMENTED | rule-based slot matching + colour rule (assumption G-2, placeholder rules); pgTAP 05 OUT-01/02/04 |
| FR-170 | Must | The system shall generate outfit suggestions each time the customer requests them and shall not store them.… | IMPLEMENTED | function is STABLE and writes nothing; pgTAP 05 OUT-05 |
| FR-175 | Must | The system shall suggest an outfit only when every one of its category slots can be filled with a wardrobe … | IMPLEMENTED | rule-based slot matching + colour rule (assumption G-2, placeholder rules); pgTAP 05 OUT-01/02/04 |
| FR-043 | Must | The system shall provide a product browsing interface. | IMPLEMENTED | app.catalog.tsx + catalog_search(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-044 | Must | The system shall display available product listings. | IMPLEMENTED | app.catalog.tsx + catalog_search(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-045 | Must | The system shall display product names and descriptions when available. | IMPLEMENTED | app.catalog.tsx + catalog_search(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-046 | Must | The system shall display product categories. | IMPLEMENTED | app.catalog.tsx + catalog_search(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-047 | Must | The system shall display the color of a product (when it has one) and its sizes, and shall mark a size as u… | IMPLEMENTED | app.catalog.tsx + catalog_search(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-048 | Must | The system shall display product prices when provided, showing the effective price of each size (FR-108) in… | IMPLEMENTED | app.catalog.tsx + catalog_search(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-049 | Must | The system shall display product images when available. | NOT VERIFIED | product image from product-images bucket; upload tested by HTTP smoke; display not tested with a real image — not yet tested |
| FR-050 | Must | The system shall display availability for each size as In stock, Low stock, or Out of stock. Exact stock qu… | IMPLEMENTED | availability labels only, no quantity in payload; pgTAP 04 SEC-08; local browser E2E 2026-11-28 (network payload checked) |
| FR-051 | Must | The system shall support searching products by name or SKU and filtering them by category. | IMPLEMENTED | search name/SKU + category filter; pgTAP 04 CAT-03 |
| FR-052 | Must | The system shall display the message "No products found" when a search returns no matching products. | IMPLEMENTED | search name/SKU + category filter; pgTAP 04 CAT-03 |
| FR-053 | Must | The system shall display product details in a consistent format. | IMPLEMENTED | app.catalog.tsx + catalog_search(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-054 | Must | The system shall not represent unavailable product information as confirmed or current information. | IMPLEMENTED | PENDING/REJECTED stores and archived products hidden; pgTAP 03/04 |
| FR-055 | Must | The system shall provide access to the approved scanner or QR-related interface. | IMPLEMENTED | QR page with manual code entry + resolve_qr(); pgTAP 04 QR-01..04; local browser E2E 2026-11-28 |
| FR-056 | Must | The system shall display on the scanner screen the instruction to point the camera at a QR code and the opt… | NOT MET | camera scanning not implemented (manual entry only) |
| FR-057 | Must | The system shall provide feedback when scanning succeeds. | IMPLEMENTED | QR page with manual code entry + resolve_qr(); pgTAP 04 QR-01..04; local browser E2E 2026-11-28 |
| FR-058 | Must | The system shall display the message "This code is not recognized" when the scanned value is not in the for… | IMPLEMENTED | "This code is not recognized."; pgTAP 04; local browser E2E 2026-11-28 |
| FR-059 | Must | The system shall present the result of a successful scan by opening the product or store page identified by… | IMPLEMENTED | QR page with manual code entry + resolve_qr(); pgTAP 04 QR-01..04; local browser E2E 2026-11-28 |
| FR-060 | Must | The system shall request camera permission from the user before scanning. | NOT MET | camera scanning not implemented (manual entry only) |
| FR-061 | Must | The system shall let the user type or paste the code text (the value defined in FR-166) into a text field w… | IMPLEMENTED | QR page with manual code entry + resolve_qr(); pgTAP 04 QR-01..04; local browser E2E 2026-11-28 |
| FR-166 | Must | The QR code shall contain a single plain-text value and nothing else (no price, stock, size, or personal da… | IMPLEMENTED | STYLINGER:PRODUCT:<store>:<sku> / STYLINGER:STORE:<store>; pgTAP 04 |
| FR-171 | Must | Scanning a QR code shall only open a product or store page. It shall not start a purchase, a payment, or a … | NOT VERIFIED | scan result only shows product/store information — not yet tested |
| FR-062 | Must | The system shall provide a nearby-store information interface. | IMPLEMENTED | app.stores.tsx + list_visible_stores(); pgTAP 03 |
| FR-063 | Must | The system shall display available store names. | IMPLEMENTED | app.stores.tsx + list_visible_stores(); pgTAP 03 |
| FR-064 | Must | The system shall display available store location or area information. | IMPLEMENTED | app.stores.tsx + list_visible_stores(); pgTAP 03 |
| FR-065 | Could | The system may display straight-line distance to a store when the user has allowed location access. | DEFERRED | distance / browser location (Could) not implemented |
| FR-066 | Could | The system may display store ratings or descriptive tags when such information is available. | PARTIAL | tags shown; ratings not modelled (G-13) |
| FR-067 | Must | The system shall display the message "No stores are available" when no store information is available. | NOT VERIFIED | "No stores are available" empty state — not yet tested |
| FR-068 | Must | The system shall identify the source or limitations of location-related information where necessary to prev… | NOT VERIFIED | stores page states locations are store-entered and distance is not calculated — not yet tested |
| FR-069 | Could | The system may detect the user's location with the browser (after consent) to calculate the distance in FR-… | DEFERRED | distance / browser location (Could) not implemented |
| FR-070 | Should | The system should provide a read-only order interface for customers. | IMPLEMENTED | read-only order pages; pgTAP 06 |
| FR-071 | Must | The system shall display only the order information that belongs to the current user (a customer's own orde… | IMPLEMENTED | RLS customer own / merchant own store / admin none; pgTAP 06 ORD-01/02, SEC-10 |
| FR-072 | Must | The system shall display the order number, order date, items, total amount, and status of each order when t… | NOT VERIFIED | order number, date, items, total, status rendered; no test data source yet — not yet tested |
| FR-073 | Must | The system shall restrict order information to authorized users. | IMPLEMENTED | RLS customer own / merchant own store / admin none; pgTAP 06 ORD-01/02, SEC-10 |
| FR-074 | Must | The system shall display the message "No orders found" when no order information is available. | NOT VERIFIED | "No orders found" empty state — not yet tested |
| FR-075 | Must | The system shall display order status only from the order data source, using the statuses Placed, Confirmed… | IMPLEMENTED | srs_order_status enum, only trusted source writes; pgTAP 06 ORD-03 |
| FR-076 | Must | The system shall display "Not available" for any order field missing from the order data source and shall s… | NOT VERIFIED | "Not available" for missing fields (shared OrdersPage) — not yet tested |
| FR-176 | Must | The system shall keep in each order line the product name, SKU, size, and unit price as they were when the … | IMPLEMENTED | write-once snapshot, survives product purge; pgTAP 04/06 |
| FR-077 | Must | The system shall provide a notification interface for authorized users. | IMPLEMENTED | notifications pages for all roles; local browser E2E 2026-11-28 |
| FR-078 | Must | The system shall display only the notifications addressed to the current user. | IMPLEMENTED | pgTAP 06 SEC-11 |
| FR-079 | Must | The system shall display notification content in a readable format. | IMPLEMENTED | notifications pages for all roles; local browser E2E 2026-11-28 |
| FR-080 | Must | The system shall label each notification with its type: account event, low stock, order status, store regis… | NOT VERIFIED | type label and "No notifications" empty state — not yet tested |
| FR-081 | Must | The system shall display the message "No notifications" when no notifications are available. | NOT VERIFIED | type label and "No notifications" empty state — not yet tested |
| FR-082 | Must | The system shall not display private notifications to unauthorized users. | IMPLEMENTED | pgTAP 06 SEC-11 |
| FR-083 | Should | The system should allow users to mark notifications as read. | IMPLEMENTED | mark as read (is_read only); pgTAP 06 |
| FR-084 | Must | The system shall generate in-application notifications for low-stock sizes, order-status changes, and accou… | IMPLEMENTED | LOW_STOCK, ORDER_STATUS, ACCOUNT_EVENT, STORE_REGISTRATION triggers; pgTAP 02/03/04/06 |
| FR-085 | Must | The system shall provide a customer profile interface. | NOT VERIFIED | profile page (names editable, e-mail/role read-only; G-15) — not yet tested |
| FR-086 | Must | The system shall display the profile information available to the current customer. | NOT VERIFIED | profile page (names editable, e-mail/role read-only; G-15) — not yet tested |
| FR-087 | Must | The system shall allow customers to update supported profile fields. | NOT VERIFIED | profile page (names editable, e-mail/role read-only; G-15) — not yet tested |
| FR-088 | Must | The system shall validate changes to mandatory or restricted fields. | IMPLEMENTED | protected columns guard; pgTAP 02 |
| FR-089 | Must | The system shall provide access to supported account settings. | PARTIAL | no separate account-settings page (password change via recovery flow) |
| FR-090 | Must | The system shall provide feedback when a profile update succeeds or fails. | NOT VERIFIED | profile page (names editable, e-mail/role read-only; G-15) — not yet tested |
| FR-091 | Must | The system shall restrict profile editing to authorized users. | IMPLEMENTED | protected columns guard; pgTAP 02 |
| FR-092 | Must | The system shall reject a profile change that is not supported or fails validation and shall display the re… | IMPLEMENTED | protected columns guard; pgTAP 02 |
| FR-093 | Must | The system shall provide an authenticated merchant with a dashboard. | IMPLEMENTED | merchant.index.tsx (active products, low-stock sizes, store status); local browser E2E 2026-11-28 |
| FR-094 | Must | The dashboard shall provide navigation to inventory, analytics, reports, orders, notifications, and store s… | PARTIAL | navigation to inventory, reports, orders, notifications, settings; no separate analytics page |
| FR-095 | Must | The dashboard shall display the number of active products and the number of sizes that are out of stock whe… | IMPLEMENTED | merchant.index.tsx (active products, low-stock sizes, store status); local browser E2E 2026-11-28 |
| FR-096 | Should | The dashboard should display the sizes that are low on stock, with their count. | NOT VERIFIED | low-stock sizes listed with quantities on the dashboard — not yet tested |
| FR-097 | Must | The dashboard shall display available store-related summaries. | IMPLEMENTED | merchant.index.tsx (active products, low-stock sizes, store status); local browser E2E 2026-11-28 |
| FR-098 | Must | The dashboard shall display a message stating which summary is unavailable when summary information cannot … | NOT VERIFIED | error state via LoadState; not tested |
| FR-099 | Must | The system shall restrict dashboard information to authorized merchant accounts. | IMPLEMENTED | merchant.index.tsx (active products, low-stock sizes, store status); local browser E2E 2026-11-28 |
| FR-100 | Must | The system shall provide an inventory listing interface. | IMPLEMENTED | inventory + product form via merchant_save_product(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-101 | Must | The system shall allow authorized merchants to view product details. | IMPLEMENTED | inventory + product form via merchant_save_product(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-102 | Must | The system shall allow authorized merchants to create product records. | IMPLEMENTED | inventory + product form via merchant_save_product(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-103 | Must | The system shall allow authorized merchants to update product records. | IMPLEMENTED | inventory + product form via merchant_save_product(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-104 | Must | The system shall allow authorized merchants to remove a product record by archiving it after a confirmation… | IMPLEMENTED | archive with confirmation; purge after 90 days (pg_cron); pgTAP 04 INV-08/09 |
| FR-105 | Must | The system shall support product names and descriptions. | IMPLEMENTED | inventory + product form via merchant_save_product(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-106 | Must | The system shall support a product identifier (SKU) that is mandatory and unique within a merchant's store.… | IMPLEMENTED | UNIQUE(store_id, sku); pgTAP 04 INV-06 |
| FR-107 | Must | The system shall support product categories. | IMPLEMENTED | inventory + product form via merchant_save_product(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-108 | Must | The system shall support a base price for each product and, optionally, a variant price for an individual s… | IMPLEMENTED | base + variant price, effective price; pgTAP 04 INV-03; local browser E2E 2026-11-28 |
| FR-109 | Must | The system shall support one optional color and one or more sizes for each product. A product sold in sever… | IMPLEMENTED | inventory + product form via merchant_save_product(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-110 | Must | The system shall support product images where available. | IMPLEMENTED | product image upload (JPEG/PNG ≤ 2 MB); HTTP smoke SEC-14/SEC-07 |
| FR-111 | Must | The system shall record stock quantity separately for each size of a product (each product variant), as a n… | IMPLEMENTED | product_sizes + product_stock_totals view; pgTAP 04 INV-05; local browser E2E 2026-11-28 |
| FR-112 | Must | The system shall validate the required product fields before saving: name, SKU, category, price greater tha… | IMPLEMENTED | field-named validation in RPC + client; pgTAP 04 INV-01/02/04; HTTP smoke; local browser E2E 2026-11-28 |
| FR-113 | Must | The system shall provide feedback when a product record is created, updated, or removed. | IMPLEMENTED | inventory + product form via merchant_save_product(); pgTAP 04; local browser E2E 2026-11-28 |
| FR-114 | Must | The system shall support product searching or filtering by approved attributes. | NOT VERIFIED | inventory search by name/SKU + category filter; "No products match" — not yet tested |
| FR-115 | Must | The system shall display the message "No products match" when no products match the selected search or filter. | NOT VERIFIED | inventory search by name/SKU + category filter; "No products match" — not yet tested |
| FR-116 | Must | The system shall display stock for each size and the product total in a clear and consistent manner. | IMPLEMENTED | product_sizes + product_stock_totals view; pgTAP 04 INV-05; local browser E2E 2026-11-28 |
| FR-117 | Must | The system shall mark a size as low stock when its quantity is equal to or below the low-stock threshold. T… | IMPLEMENTED | threshold default 5, editable; pgTAP 03/04 INV-10 |
| FR-118 | Must | The system shall prevent unauthorized users from modifying merchant inventory. | IMPLEMENTED | pgTAP 04 SEC-06; direct writes blocked |
| FR-148 | Must | The system shall calculate the total stock of a product as the sum of the stock of its sizes. The total sha… | IMPLEMENTED | product_sizes + product_stock_totals view; pgTAP 04 INV-05; local browser E2E 2026-11-28 |
| FR-169 | Must | The system shall reject a stock quantity that is negative, fractional, or not a number, and shall reject an… | IMPLEMENTED | field-named validation in RPC + client; pgTAP 04 INV-01/02/04; HTTP smoke; local browser E2E 2026-11-28 |
| FR-119 | Must | The system shall provide a merchant analytics interface. | PARTIAL | reports page replaces a separate analytics page |
| FR-120 | Must | The system shall provide a reporting interface. | NOT VERIFIED | merchant.reports.tsx computed from the merchant's own rows (RLS); not separately tested — not yet tested |
| FR-121 | Must | The system shall present available inventory summaries. | NOT VERIFIED | merchant.reports.tsx computed from the merchant's own rows (RLS); not separately tested — not yet tested |
| FR-122 | Must | The system shall support a low-stock report listing each product size whose quantity is equal to or below t… | NOT VERIFIED | merchant.reports.tsx computed from the merchant's own rows (RLS); not separately tested — not yet tested |
| FR-123 | Must | The system shall support a product catalog summary. | NOT VERIFIED | merchant.reports.tsx computed from the merchant's own rows (RLS); not separately tested — not yet tested |
| FR-124 | Must | The system shall support a pricing overview based on available product data. | NOT VERIFIED | merchant.reports.tsx computed from the merchant's own rows (RLS); not separately tested — not yet tested |
| FR-125 | Could | The system may provide a store overview based on the store settings. | DEFERRED | store overview (Could) not implemented |
| FR-126 | Must | The system shall present charts and summaries with clear labels. | PARTIAL | summaries and tables with labels; no charts |
| FR-127 | Must | The system shall ensure that report values are derived from the applicable data source. | NOT VERIFIED | merchant.reports.tsx computed from the merchant's own rows (RLS); not separately tested — not yet tested |
| FR-128 | Must | The system shall display a message stating that the report cannot be generated because no data is available… | NOT VERIFIED | empty-data message — not yet tested |
| FR-129 | Must | The system shall restrict reports to authorized merchant users. | NOT VERIFIED | merchant.reports.tsx computed from the merchant's own rows (RLS); not separately tested — not yet tested |
| FR-130 | Must | The system shall identify the reporting period of a report. The date filter defaults to the last 30 days, a… | PARTIAL | reports describe the current catalogue; no selectable period (no order-based reports yet) |
| FR-131 | Could | The system may allow merchants to export a report as a CSV file. | NOT VERIFIED | low-stock report CSV export (Could) — not yet tested |
| FR-132 | Should | The system should provide a read-only order interface for merchants. | IMPLEMENTED | read-only order pages; pgTAP 06 |
| FR-133 | Must | The system shall display order information available to the authorized merchant. | IMPLEMENTED | RLS customer own / merchant own store / admin none; pgTAP 06 ORD-01/02, SEC-10 |
| FR-134 | Must | The system shall display the order number, order date, items, total amount, and status of each order when t… | NOT VERIFIED | order number, date, items, total, status rendered; no test data source yet — not yet tested |
| FR-135 | Must | The system shall display order status as supplied by the order data source, using the statuses in FR-075. | IMPLEMENTED | srs_order_status enum, only trusted source writes; pgTAP 06 ORD-03 |
| FR-136 | Must | The system shall display the message "No orders found" when no order information is available. | NOT VERIFIED | "No orders found" empty state — not yet tested |
| FR-137 | Must | The system shall prevent merchants from accessing order records they are not authorized to view. | IMPLEMENTED | RLS customer own / merchant own store / admin none; pgTAP 06 ORD-01/02, SEC-10 |
| FR-138 | Must | The system shall provide feedback when an order-related operation fails. | NOT VERIFIED | error state via LoadState; not tested |
| FR-139 | Must | The system shall provide merchants with access to their notification interface. | IMPLEMENTED | notifications pages for all roles; local browser E2E 2026-11-28 |
| FR-140 | Must | The system shall display available merchant-related notifications. | IMPLEMENTED | notifications pages for all roles; local browser E2E 2026-11-28 |
| FR-141 | Must | The system shall provide access to supported store settings. | IMPLEMENTED | merchant.settings.tsx; pgTAP 03; local browser E2E 2026-11-28 |
| FR-142 | Must | The system shall display available store configuration information. | IMPLEMENTED | merchant.settings.tsx; pgTAP 03; local browser E2E 2026-11-28 |
| FR-143 | Must | The system shall allow authorized merchants to update the store name, description, address, area, city, pho… | IMPLEMENTED | pgTAP 03 ADM-06/07 (threshold ≥ 0, non-empty key fields) |
| FR-144 | Must | The system shall validate store-settings changes before saving: the store name, address, area, and city mus… | IMPLEMENTED | pgTAP 03 ADM-06/07 (threshold ≥ 0, non-empty key fields) |
| FR-145 | Must | The system shall provide feedback when a settings update succeeds or fails. | IMPLEMENTED | merchant.settings.tsx; pgTAP 03; local browser E2E 2026-11-28 |
| FR-146 | Must | The system shall restrict store settings to authorized merchant users. | IMPLEMENTED | merchant.settings.tsx; pgTAP 03; local browser E2E 2026-11-28 |
| FR-147 | Could | The system may allow merchants to generate, download, and print a QR code for a product (encoding its store… | PARTIAL | QR values listed and copyable; no image download/print (Could) |
| FR-154 | Must | The system shall provide an authenticated Administrator with an administrator interface for reviewing store… | IMPLEMENTED | admin area + admin_list_store_applications(); pgTAP 03; local browser E2E 2026-11-28 |
| FR-155 | Must | The system shall let the Administrator view the list of store registration applications, showing for each t… | IMPLEMENTED | admin area + admin_list_store_applications(); pgTAP 03; local browser E2E 2026-11-28 |
| FR-156 | Must | The system shall let the Administrator review the store details submitted with an application. | IMPLEMENTED | admin area + admin_list_store_applications(); pgTAP 03; local browser E2E 2026-11-28 |
| FR-157 | Must | The system shall let the Administrator approve an application, which sets the store status to Verified. | IMPLEMENTED | approve/reject (reason); pgTAP 03; local browser E2E 2026-11-28 (approve) |
| FR-158 | Must | The system shall let the Administrator reject an application, which sets the store status to Rejected. A re… | IMPLEMENTED | approve/reject (reason); pgTAP 03; local browser E2E 2026-11-28 (approve) |
| FR-159 | Must | The system shall show the store verification status (Pending, Verified, or Rejected) to the Administrator f… | IMPLEMENTED | admin area + admin_list_store_applications(); pgTAP 03; local browser E2E 2026-11-28 |
| FR-160 | Must | The system shall show a store, and the active (non-archived) products of that store, to customers only when… | IMPLEMENTED | pgTAP 03/04 SEC-08/09; local browser E2E 2026-11-28 |
| FR-161 | Must | When the Administrator rejects a store, the system shall send an in-application notification to the merchan… | IMPLEMENTED | pgTAP 03 (rejection, resubmission, re-verification, e-mail-confirmed notifications) |
| FR-162 | Must | The system shall allow a merchant whose store is Rejected to edit the store details and resubmit the applic… | IMPLEMENTED | pgTAP 03 ADM-04/05/06 |
| FR-163 | Must | When an application becomes available for review (FR-172), is resubmitted (FR-162), or returns to Pending (… | IMPLEMENTED | pgTAP 03 (rejection, resubmission, re-verification, e-mail-confirmed notifications) |
| FR-164 | Must | A Verified store shall need re-verification when its merchant changes the store name, address, area, or cit… | IMPLEMENTED | pgTAP 03 ADM-04/05/06 |
| FR-174 | Must | When a Verified store returns to Pending under FR-164, the system shall notify the merchant. Changes to the… | IMPLEMENTED | pgTAP 03 (rejection, resubmission, re-verification, e-mail-confirmed notifications) |
| FR-165 | Must | The system shall limit the Administrator to the functions marked for the Administrator in Section 2.3.5. Th… | IMPLEMENTED | no admin policies on customer/merchant data; pgTAP 01/04/05/06 SEC-05; local browser E2E 2026-11-28 |
| FR-167 | Must | The system shall record exactly one verification status for each store: Pending (submitted and awaiting rev… | IMPLEMENTED | pgTAP 03 ADM-04/05/06 |
| FR-168 | Must | The system shall change a store status only as follows: Pending to Verified (FR-157), Pending to Rejected (… | IMPLEMENTED | pgTAP 03 ADM-04/05/06 |
| NFR-001 | Must | The system shall display standard pages within 3 seconds for at least 95% of requests under normal load. | NOT STARTED | no performance/load test yet (k6 planned) |
| NFR-002 | Must | The system shall complete routine operations, such as viewing product information and opening dashboard pag… | NOT STARTED | no performance/load test yet (k6 planned) |
| NFR-003 | Must | The system shall display a loading indicator when an operation takes longer than 1 second. | NOT VERIFIED | loading indicator on data pages (LoadState) — not yet tested |
| NFR-004 | Must | Product listings and reports shall meet NFR-001 and NFR-005 with up to 10,000 products and 5,000 registered… | NOT STARTED | no performance/load test yet (k6 planned) |
| NFR-005 | Must | Search and filtering shall return results within 2 seconds for a catalog of up to 10,000 products. | NOT STARTED | no performance/load test yet (k6 planned) |
| NFR-006 | Must | The system shall not send the same data request more than once for one user action on a screen. | NOT VERIFIED | no recorded evidence yet |
| NFR-007 | Must | The system shall support at least 100 concurrent users while meeting NFR-001. | NOT STARTED | no performance/load test yet (k6 planned) |
| NFR-008 | Must | Performance testing shall use a load-testing tool that simulates 100 concurrent users performing browsing, … | NOT STARTED | no performance/load test yet (k6 planned) |
| NFR-009 | Must | The system shall validate user input before performing operations that could result in incorrect records. | IMPLEMENTED | server-side validation in RPCs/constraints; pgTAP 04; HTTP smoke |
| NFR-010 | Must | The system shall display a message that names the operation that failed whenever an operation fails. | NOT VERIFIED | no recorded evidence yet |
| NFR-011 | Must | The system shall not present unavailable product, store, or order information as confirmed information. | NOT VERIFIED | no recorded evidence yet |
| NFR-012 | Must | The system shall identify limitations in location-related information when necessary to avoid misleading us… | NOT VERIFIED | stores page states location limitations — not yet tested |
| NFR-013 | Must | The system shall avoid presenting outfit suggestions as guaranteed results or professional advice. | NOT VERIFIED | no recorded evidence yet |
| NFR-014 | Must | The system shall ask for confirmation before a wardrobe item is removed or a product is archived (FR-026, F… | NOT VERIFIED | confirm dialog before removing a wardrobe item — not yet tested |
| NFR-015 | Must | The system shall handle unavailable external services without causing unrelated functions to fail unnecessa… | NOT VERIFIED | no recorded evidence yet |
| NFR-016 | Must | The system shall require authentication before allowing access to protected account functions. | IMPLEMENTED | RLS + RPC role checks; pgTAP 01–06; HTTP smoke |
| NFR-017 | Must | The system shall enforce role-based authorization for customer, merchant, and administrator features. | IMPLEMENTED | RLS + RPC role checks; pgTAP 01–06; HTTP smoke |
| NFR-018 | Must | The system shall prevent unauthorized access to another user's private information. | IMPLEMENTED | RLS + RPC role checks; pgTAP 01–06; HTTP smoke |
| NFR-019 | Must | The system shall store passwords only as salted hashes and shall never store or display them in plain text. | IMPLEMENTED | Supabase Auth bcrypt hashes; app never reads them |
| NFR-020 | Must | The system shall use secure communication protocols when transmitting sensitive information over public net… | NOT VERIFIED | no recorded evidence yet |
| NFR-021 | Must | The system shall validate user input on the server and shall encode or reject input containing script or ma… | IMPLEMENTED | server-side validation in RPCs/constraints; pgTAP 04; HTTP smoke |
| NFR-022 | Must | The system shall restrict product and inventory modifications to authorized users. | IMPLEMENTED | RLS + RPC role checks; pgTAP 01–06; HTTP smoke |
| NFR-023 | Must | The system shall restrict access to merchant reports and store settings according to the approved permissio… | IMPLEMENTED | RLS + RPC role checks; pgTAP 01–06; HTTP smoke |
| NFR-024 | Must | The system shall avoid exposing passwords, secret credentials, or other sensitive information in user-facin… | IMPLEMENTED | generic 42501 message; pytest; HTTP smoke SEC-15 |
| NFR-025 | Must | The system shall provide an account-recovery process that follows the approved security policy. | NOT VERIFIED | no recorded evidence yet |
| NFR-026 | Must | The system shall handle session termination and logout according to the approved authentication policy. | IMPLEMENTED | sign-out + 30-min idle sign-out; local browser E2E 2026-11-28 (sign-out) |
| NFR-027 | Must | The system shall follow applicable privacy and data-protection requirements agreed upon with the client. | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| NFR-028 | Must | The system shall back up important data daily and keep each backup for 30 days. The recovery point objectiv… | NOT STARTED | daily backups not configured (Free plan has none; pg_dump job planned) |
| NFR-029 | Must | The system shall check the user's role and ownership of the record before every operation that reads or cha… | IMPLEMENTED | RLS + RPC role checks; pgTAP 01–06; HTTP smoke |
| NFR-030 | Must | The system shall handle authentication and authorization failures without disclosing unnecessary security d… | IMPLEMENTED | generic 42501 message; pytest; HTTP smoke SEC-15 |
| NFR-031 | Must | The system shall provide one consistent interface for customers, merchants, and administrators in which eac… | NOT VERIFIED | no recorded evidence yet |
| NFR-032 | Must | Navigation and terminology shall be consistent across related screens. | NOT VERIFIED | no recorded evidence yet |
| NFR-033 | Must | The system shall provide clear validation, success, and error messages. | NOT VERIFIED | no recorded evidence yet |
| NFR-034 | Must | The system should minimize unnecessary steps for common operations. | NOT VERIFIED | no recorded evidence yet |
| NFR-035 | Must | Product and wardrobe information shall be presented in a readable and organized manner. | NOT VERIFIED | no recorded evidence yet |
| NFR-036 | Must | The system shall handle invalid input and expected operational errors without uncontrolled failure. | NOT VERIFIED | no recorded evidence yet |
| NFR-037 | Must | The system shall provide consistent results for successfully completed operations. | NOT VERIFIED | no recorded evidence yet |
| NFR-038 | Must | The system should preserve important information according to the approved data-management policy. | NOT VERIFIED | no recorded evidence yet |
| NFR-039 | Must | The system shall communicate when an operation has not completed successfully. | NOT VERIFIED | no recorded evidence yet |
| NFR-040 | Must | The system shall be available at least 99% of the time each month between 06:00 and 24:00 IST, excluding pl… | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| NFR-041 | Must | Planned maintenance shall be announced at least 24 hours in advance (TBD-018). | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| NFR-042 | Must | Failure of an optional external service shall not stop customer or merchant functions that do not depend on… | NOT VERIFIED | no recorded evidence yet |
| NFR-043 | Must | The system shall be organized so that approved features can be updated without requiring unnecessary change… | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| NFR-044 | Must | Functional requirements and business rules shall be documented sufficiently to support future maintenance. | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| NFR-045 | Must | Changes to product categories, validation rules, and supported settings should be manageable through an app… | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| NFR-046 | Must | The system should support growth in users, products, and records within the capacity defined by the client. | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| NFR-047 | Must | Performance and resource requirements shall be reviewed when the expected number of users or data volume in… | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| NFR-048 | Must | The system shall support the browser and operating-system combinations listed in Section 2.4. | NOT VERIFIED | no recorded evidence yet |
| NFR-049 | Must | The system shall provide a consistent experience across the supported environments. | NOT VERIFIED | no recorded evidence yet |
| NFR-050 | Must | Any feature requiring a specific device capability shall identify that requirement to the user. | NOT VERIFIED | no recorded evidence yet |
| NFR-051 | Must | The system should use readable text, clear labels, and sufficient visual distinction between interface elem… | NOT VERIFIED | no recorded evidence yet |
| NFR-052 | Must | Important actions should be identifiable without relying solely on color. | NOT VERIFIED | no recorded evidence yet |
| NFR-053 | Must | Forms shall display each error message next to the field that failed validation. | NOT VERIFIED | no recorded evidence yet |
| NFR-054 | Must | Accessibility testing shall be performed against WCAG 2.1 Level AA (TBD-021). | NOT STARTED | WCAG 2.1 AA (axe) testing not done |
| NFR-055 | Must | The system shall validate product, stock, and other important records before saving changes. | IMPLEMENTED | server-side validation in RPCs/constraints; pgTAP 04; HTTP smoke |
| NFR-056 | Must | The system shall avoid displaying inconsistent information after a successfully completed update. | NOT VERIFIED | no recorded evidence yet |
| NFR-057 | Must | The system shall validate records before saving them (NFR-055) and shall back them up as defined in NFR-028. | IMPLEMENTED | server-side validation in RPCs/constraints; pgTAP 04; HTTP smoke |
| NFR-058 | Must | Reported totals and summaries shall be calculated from the applicable underlying information. | NOT VERIFIED | reports computed from the same rows the merchant sees — not yet tested |
| BR-001 | Must | Users shall access system functions according to their assigned roles and permissions. | IMPLEMENTED | pgTAP 01–06 |
| BR-002 | Must | Customers shall only access personal information and records they are authorized to view or manage. | IMPLEMENTED | pgTAP 01–06 |
| BR-003 | Must | Merchants shall only modify product and store information they are authorized to manage. | IMPLEMENTED | pgTAP 01–06 |
| BR-004 | Must | Mandatory product information shall be supplied before a product record is accepted. | IMPLEMENTED | pgTAP 04 |
| BR-005 | Must | Product prices shall be shown in Indian Rupees (INR, ₹) with two decimal places. | IMPLEMENTED | formatINR (₹, 2 dp) seen in local browser E2E 2026-11-28 |
| BR-006 | Must | Stock quantities shall be recorded per size as non-negative whole numbers and shall never be reduced below … | IMPLEMENTED | pgTAP 04 |
| BR-007 | Must | A product shall be identified by its SKU, which shall be unique within a store. A size of a product is iden… | IMPLEMENTED | pgTAP 04 |
| BR-008 | Must | A size shall be treated as low stock when its quantity is equal to or below the store's low-stock threshold… | IMPLEMENTED | pgTAP 04 |
| BR-009 | Must | Reports shall represent the information available from their approved data sources and shall not present un… | NOT VERIFIED | no recorded evidence yet |
| BR-010 | Must | Outfit suggestions shall be generated only by the rule-based method in FR-042 from the customer's wardrobe … | IMPLEMENTED | pgTAP 05 |
| BR-011 | Must | Store distance shall be shown only when the browser supplies the user's location with the user's consent; o… | DEFERRED | distance not shown at all |
| BR-012 | Must | Order status information shall reflect the order data source. | IMPLEMENTED | pgTAP 06 |
| BR-013 | Must | Access to protected functions shall require the user to be logged in and to hold the role permitted for the… | IMPLEMENTED | pgTAP 01–06 |
| BR-014 | Must | Removal of a product shall archive it for 90 days before permanent deletion. Other records follow the reten… | IMPLEMENTED | pgTAP 04 INV-09 + pg_cron job |
| BR-015 | Must | Notifications shall be presented only to the users or roles for whom they are intended. | IMPLEMENTED | pgTAP 01–06 |
| BR-016 | Must | Features that depend on external services shall follow the availability and usage conditions of those servi… | NOT VERIFIED | no recorded evidence yet |
| BR-017 | Must | Stock shall be maintained per size, and the product total shall always be derived from the size stocks. | IMPLEMENTED | pgTAP 04 |
| BR-018 | Must | The effective price of a size is its variant price when one is set; otherwise it is the base price of the p… | IMPLEMENTED | pgTAP 04 |
| BR-019 | Must | Only stores with the status Verified, and their active (non-archived) products, shall be visible to customers. | IMPLEMENTED | pgTAP 03/04 |
| BR-020 | Must | A merchant's store shall be approved by the Administrator. E-mail verification alone shall not make a store… | IMPLEMENTED | pgTAP 03/04 |
| BR-021 | Must | Order records shall keep the product details as they were when the order was placed and shall not change wh… | IMPLEMENTED | pgTAP 04/06 |
| OR-001 | Must | The system shall validate mandatory fields before accepting submitted records. | IMPLEMENTED | pgTAP 04; HTTP smoke; local browser E2E 2026-11-28 |
| OR-002 | Must | The system shall validate numeric values according to the business rules: price (and variant price, when en… | IMPLEMENTED | pgTAP 04; HTTP smoke; local browser E2E 2026-11-28 |
| OR-003 | Must | The system shall reject invalid data that violates mandatory business rules. | IMPLEMENTED | pgTAP 04; HTTP smoke; local browser E2E 2026-11-28 |
| OR-004 | Must | The system shall display, for each invalid field, a message stating the rule it breaks. | IMPLEMENTED | pgTAP 04; HTTP smoke; local browser E2E 2026-11-28 |
| OR-005 | Must | The system shall validate the mandatory fields and value formats of the product, wardrobe, profile, and set… | IMPLEMENTED | pgTAP 04; HTTP smoke; local browser E2E 2026-11-28 |
| OR-006 | Must | The system shall prevent unauthorized modifications to protected data. | IMPLEMENTED | pgTAP 04; HTTP smoke; local browser E2E 2026-11-28 |
| OR-007 | Must | Retention periods (TBD-019, TBD-023): accounts until the user requests deletion plus 30 days; wardrobe item… | PARTIAL | archived products and notifications purged after 90 days; account deletion not implemented (G-19) |
| OR-008 | Must | The system shall follow the backup and recovery policy in NFR-028: daily backup, 30-day retention, recovery… | NOT STARTED | backup/restore not set up |
| OR-009 | Must | Data deletion shall follow the retention and deletion rules in OR-007. | PARTIAL | archived products and notifications purged after 90 days; account deletion not implemented (G-19) |
| OR-010 | Must | A recovery procedure shall be documented and tested before deployment. | NOT STARTED | backup/restore not set up |
| OR-011 | Must | The system shall follow applicable privacy and data-protection obligations established for the project. | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| OR-012 | Must | The system shall collect and process only information required for its approved purposes. | IMPLEMENTED | biometric/legacy tables denied; app collects only SRS fields |
| OR-013 | Must | The system shall use external services according to the applicable contractual and usage requirements. | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| OR-014 | Must | The design takes into account the Information Technology Act, 2000 and the Digital Personal Data Protection… | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| OR-015 | Must | Each Must functional requirement shall be verified by a test or review and is required for acceptance. Each… | PARTIAL | automated tests cover the database and API; UI Musts verified manually; see PROJECT_STATUS.md |
| OR-016 | Must | Nonfunctional requirements shall be evaluated using agreed verification methods. | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| OR-017 | Must | The client shall review the delivered functionality against the approved requirements. | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| OR-018 | Must | No TBD remains open in this version. Any new open item shall be reviewed and approved before the affected f… | PROCESS / CLIENT | process, review or client activity; not a code deliverable |
| OR-019 | Must | Changes to the approved scope shall be recorded and reviewed through an agreed change-management process. | PROCESS / CLIENT | process, review or client activity; not a code deliverable |

## Notes
- SRS Appendices B, C and D (TBD baseline values) are referenced but absent from the supplied file (SDD gap G-1). Requirements that depend on TBD-006/007 (colour rule) can't be fully specified until they're supplied.
- Deferred Should/Could items and open work are listed in `docs/PROJECT_STATUS.md` (OR-015).
