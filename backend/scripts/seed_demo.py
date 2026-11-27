"""Seed a Stylinger demo database with three role accounts and safe sample data.

Creates (idempotently) through the same API paths the app uses:
  * administrator  (operator path, FR-177; demo account has no forced password change)
  * merchant       with a VERIFIED store (registered by the merchant, approved by the administrator)
  * customer       with a few wardrobe items
  * three products with per-size stock in the merchant's store

Nothing here is real data. Passwords are read from the environment and never printed or stored.

Required environment (backend/.env.local or the shell):
    SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
    DEMO_PASSWORD            password for all three demo accounts (FR-004 policy)
    DEMO_EMAIL_DOMAIN        optional, default example.com  (accounts: demo-customer@…, demo-merchant@…, demo-admin@…)

Safety: the target project ref must be passed explicitly and must match SUPABASE_URL:
    python scripts/seed_demo.py --project-ref <demo-ref>
    python scripts/seed_demo.py --local            (local Supabase stack)
"""
import argparse
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.core.config import settings  # noqa: E402

LOCAL = {"127.0.0.1", "localhost", "host.docker.internal"}
T = httpx.Timeout(20.0)

PRODUCTS = [
    ("DEMO-KUR-01", "Cotton Kurti", "Ethnic Wear", "1299.50", "Blue", "Hand-block printed cotton kurti.",
     [("S", 8, None), ("M", 3, None), ("L", 10, "1399.00")]),
    ("DEMO-TEE-01", "Organic Crew Tee", "Top", "499.00", "White", "Soft organic cotton crew-neck tee.",
     [("S", 12, None), ("M", 0, None), ("L", 6, None)]),
    ("DEMO-JNS-01", "Straight Fit Jeans", "Bottom", "1899.00", "Indigo", "Mid-rise straight fit denim.",
     [("30", 4, None), ("32", 9, None), ("34", 2, "1999.00")]),
]
WARDROBE = [
    ("Navy crew tee", "Top", "navy", "M"),
    ("White linen shirt", "Top", "white", "M"),
    ("Indigo jeans", "Bottom", "blue", "32"),
    ("Black sneakers", "Footwear", "black", "9"),
    ("Olive bomber jacket", "Outerwear", "olive", "M"),
]


def fail(msg: str) -> None:
    print(f"ERROR: {msg}", file=sys.stderr)
    raise SystemExit(1)


class Api:
    def __init__(self) -> None:
        self.url = settings.supabase_url.rstrip("/")
        self.svc = {"apikey": settings.supabase_service_role_key,
                    "Authorization": f"Bearer {settings.supabase_service_role_key}"}

    def user_headers(self, token: str) -> dict[str, str]:
        return {"apikey": settings.supabase_anon_key, "Authorization": f"Bearer {token}"}

    def find_user(self, email: str) -> str | None:
        r = httpx.get(f"{self.url}/rest/v1/profiles", headers=self.svc,
                      params={"select": "id", "email": f"eq.{email}"}, timeout=T)
        r.raise_for_status()
        rows = r.json()
        return rows[0]["id"] if rows else None

    def ensure_user(self, email: str, password: str, role: str, first: str, last: str) -> str:
        uid = self.find_user(email)
        if uid:
            return uid
        r = httpx.post(f"{self.url}/auth/v1/admin/users", headers=self.svc, timeout=T, json={
            "email": email, "password": password, "email_confirm": True,
            "user_metadata": {"role": "merchant" if role == "admin" else role, "first_name": first, "last_name": last}})
        if r.status_code not in (200, 201):
            fail(f"could not create {email}: {r.status_code} {r.json().get('msg', '')}")
        uid = r.json()["id"]
        if role == "admin":  # operator path (FR-177); the trigger never grants admin
            r = httpx.patch(f"{self.url}/rest/v1/profiles", headers={**self.svc, "Prefer": "return=minimal"},
                            params={"id": f"eq.{uid}"}, json={"role": "admin", "must_change_password": False}, timeout=T)
            r.raise_for_status()
        return uid

    def sign_in(self, email: str, password: str) -> str:
        r = httpx.post(f"{self.url}/auth/v1/token", params={"grant_type": "password"},
                       headers={"apikey": settings.supabase_anon_key}, json={"email": email, "password": password}, timeout=T)
        if r.status_code != 200:
            fail(f"sign-in failed for {email} ({r.status_code})")
        return r.json()["access_token"]

    def rpc(self, name: str, args: dict, token: str):
        r = httpx.post(f"{self.url}/rest/v1/rpc/{name}", headers=self.user_headers(token), json=args, timeout=T)
        if r.status_code >= 300:
            fail(f"{name}: {r.status_code} {r.json().get('message', '')}")
        return r.json() if r.content else None

    def get(self, path: str, token: str, **params) -> list:
        r = httpx.get(f"{self.url}/rest/v1/{path}", headers=self.user_headers(token), params=params, timeout=T)
        r.raise_for_status()
        return r.json()


def main() -> int:
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--project-ref", help="hosted demo project ref; must appear in SUPABASE_URL")
    g.add_argument("--local", action="store_true", help="local Supabase stack")
    a = ap.parse_args()

    host = urlparse(settings.supabase_url).hostname or ""
    if a.local and host not in LOCAL:
        fail("--local given but SUPABASE_URL is not local")
    if a.project_ref and host != f"{a.project_ref}.supabase.co":
        fail("SUPABASE_URL does not belong to the given --project-ref")
    password = os.environ.get("DEMO_PASSWORD", "")
    if len(password) < 8:
        fail("set DEMO_PASSWORD (8+ chars, upper, lower, digit, symbol)")
    domain = os.environ.get("DEMO_EMAIL_DOMAIN", "example.com")
    emails = {r: f"demo-{r}@{domain}" for r in ("customer", "merchant", "admin")}

    api = Api()
    api.ensure_user(emails["admin"], password, "admin", "Demo", "Administrator")
    api.ensure_user(emails["merchant"], password, "merchant", "Demo", "Merchant")
    api.ensure_user(emails["customer"], password, "customer", "Demo", "Customer")

    m_tok = api.sign_in(emails["merchant"], password)
    stores = api.get("stores", m_tok, select="id,verification_status")
    if not stores:
        api.rpc("register_store", {"p_name": "Stylinger Demo Boutique", "p_address": "1 University Road",
                                   "p_area": "Fatehgunj", "p_city": "Vadodara",
                                   "p_description": "Demonstration store for the Stylinger college project.",
                                   "p_phone": "+91 00000 00000", "p_opening_hours": "Mon–Sat 10:00–21:00",
                                   "p_tags": ["demo", "women", "men"], "p_low_stock_threshold": 5}, m_tok)
        stores = api.get("stores", m_tok, select="id,verification_status")
    store_id = stores[0]["id"]
    if stores[0]["verification_status"] == "PENDING":
        a_tok = api.sign_in(emails["admin"], password)
        api.rpc("approve_store", {"p_store_id": store_id}, a_tok)

    cats = {c["name"]: c["id"] for c in api.get("categories", m_tok, select="id,name")}
    existing = {p["sku"] for p in api.get("products", m_tok, select="sku")}
    for sku, name, cat, price, color, desc, sizes in PRODUCTS:
        if sku in existing:
            continue
        api.rpc("merchant_save_product", {
            "p_product_id": None, "p_sku": sku, "p_name": name, "p_category_id": cats[cat], "p_price": float(price),
            "p_sizes": [{"size_value": s, "stock_quantity": q, "variant_price": float(v) if v else None} for s, q, v in sizes],
            "p_description": desc, "p_color": color, "p_image_ref": None}, m_tok)

    c_tok = api.sign_in(emails["customer"], password)
    have = {w["custom_item_name"] for w in api.get("wardrobe_items", c_tok, select="custom_item_name")}
    wid = api.rpc("my_wardrobe_id", {}, c_tok)
    for name, cat, color, size in WARDROBE:
        if name in have:
            continue
        r = httpx.post(f"{api.url}/rest/v1/wardrobe_items", headers=api.user_headers(c_tok), timeout=T,
                       json={"wardrobe_id": wid, "custom_item_name": name, "category": cat, "color": color, "size": size})
        if r.status_code >= 300:
            fail(f"wardrobe item {name}: {r.status_code}")

    print("Demo data ready:")
    for role, email in emails.items():
        print(f"  {role:<9} {email}  (password: value of DEMO_PASSWORD)")
    print(f"  store     Stylinger Demo Boutique (VERIFIED), {len(PRODUCTS)} products, {len(WARDROBE)} wardrobe items")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
