"""Local-only HTTP smoke test for the Phase 4.1 database (Auth + PostgREST + Storage).

Covers what pgTAP cannot: real GoTrue signups, PostgREST error shapes and Storage upload limits.
Refuses to run against anything but 127.0.0.1/localhost. Creates throwaway @example.test users and
deletes them (and their objects) at the end.

Run:  python -I supabase/tests/http/local_api_smoke.py   (reads backend/.env.local)
Hosted demo project:  python -I supabase/tests/http/local_api_smoke.py --hosted <project-ref>
      (reads backend/.env.demo.local; the URL must belong to <project-ref>; test users are created through
       the Admin API because the hosted default mailer only delivers to organisation members)
"""
import json
import os
import secrets
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HOSTED = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == "--hosted" else None
env = {}
ENV_FILE = ROOT / "backend" / (".env.demo.local" if HOSTED else ".env.local")
for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip()
URL, ANON, SERVICE = env["SUPABASE_URL"], env["SUPABASE_ANON_KEY"], env["SUPABASE_SERVICE_ROLE_KEY"]
if HOSTED:
    if URL.rstrip("/") != f"https://{HOSTED}.supabase.co":
        sys.exit("refusing: SUPABASE_URL does not belong to the given --hosted project ref")
elif not (URL.startswith("http://127.0.0.1:") or URL.startswith("http://localhost:")):
    sys.exit("refusing to run against a non-local Supabase URL")

results = []
created_users = []
created_objects = []


def call(method, path, body=None, token=None, key=ANON, headers=None, raw=None, ctype="application/json"):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    h = {"apikey": key, "Content-Type": ctype}
    if token:
        h["Authorization"] = "Bearer " + token
    h.update(headers or {})
    req = urllib.request.Request(URL + path, method=method, data=data, headers=h)
    try:
        with urllib.request.urlopen(req) as r:
            txt = r.read().decode() or "null"
            return r.status, json.loads(txt) if txt.strip()[:1] in "[{n\"0123456789tf" else txt
    except urllib.error.HTTPError as e:
        txt = e.read().decode()
        try:
            return e.code, json.loads(txt)
        except ValueError:
            return e.code, txt


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"))


def signup(role):
    email = f"smoke-{role}-{secrets.token_hex(4)}@example.test"
    pw = "Aa1!" + secrets.token_urlsafe(12)
    if HOSTED:   # Admin API with the same metadata: exercises the signup trigger (role allow-list)
        st, d = call("POST", "/auth/v1/admin/users", {"email": email, "password": pw, "email_confirm": False,
                     "user_metadata": {"role": role, "first_name": "Smoke"}}, token=SERVICE, key=SERVICE)
    else:
        st, d = call("POST", "/auth/v1/signup", {"email": email, "password": pw, "data": {"role": role, "first_name": "Smoke"}})
    assert st == 200, (st, d)
    uid = d.get("id") or d["user"]["id"]
    created_users.append(uid)
    if not d.get("access_token"):   # e-mail confirmation on (FR-149): confirm via admin API, then sign in
        st, _ = call("POST", "/auth/v1/token?grant_type=password", {"email": email, "password": pw})
        assert st == 400, "unconfirmed user must not sign in (FR-149)"
        call("PUT", f"/auth/v1/admin/users/{uid}", {"email_confirm": True}, token=SERVICE, key=SERVICE)
    st, tok = call("POST", "/auth/v1/token?grant_type=password", {"email": email, "password": pw})
    assert st == 200, (st, tok)
    return uid, tok["access_token"]


svc = dict(token=SERVICE, key=SERVICE)
try:
    # SEC-02 via real GoTrue signup
    adm_id, adm_tok = signup("admin")
    st, d = call("GET", f"/rest/v1/profiles?select=role&id=eq.{adm_id}", token=adm_tok)
    check("SEC-02 signup with role=admin yields customer", st == 200 and d == [{"role": "customer"}], d)

    cust_id, cust_tok = signup("customer")
    merch_id, merch_tok = signup("merchant")
    merch2_id, merch2_tok = signup("merchant")

    # SEC-01 via PostgREST
    st, d = call("PATCH", f"/rest/v1/profiles?id=eq.{cust_id}", {"role": "admin"}, token=cust_tok)
    check("SEC-01 PATCH role=admin rejected (403/42501)", st in (401, 403) and isinstance(d, dict) and d.get("code") == "42501", (st, d))
    st, d = call("GET", f"/rest/v1/profiles?select=role&id=eq.{cust_id}", token=cust_tok)
    check("SEC-01 role unchanged", d == [{"role": "customer"}], d)

    # SEC-09 anon
    st, d = call("GET", "/rest/v1/stores?select=id")
    check("SEC-09 anon cannot read stores", st in (401, 403), (st, d))
    st, d = call("POST", "/rest/v1/rpc/catalog_search", {})
    check("anon cannot call catalog RPC", st in (401, 403, 404), (st, d))
    st, d = call("POST", "/rest/v1/rpc/is_admin", {})
    check("anon cannot call legacy is_admin RPC", st in (401, 403, 404), (st, d))

    # store + product as merchant
    st, store_id = call("POST", "/rest/v1/rpc/register_store",
                        {"p_name": "Smoke Store", "p_address": "1 Road", "p_area": "Alkapuri", "p_city": "Vadodara"}, token=merch_tok)
    check("merchant registers store via RPC", st == 200 and isinstance(store_id, str), (st, store_id))
    st, cats = call("GET", "/rest/v1/categories?select=id,name&name=eq.Top", token=merch_tok)
    cat = cats[0]["id"]
    st, prod_id = call("POST", "/rest/v1/rpc/merchant_save_product",
                       {"p_product_id": None, "p_sku": "SMK-1", "p_name": "Smoke Tee", "p_category_id": cat, "p_price": 499.5,
                        "p_sizes": [{"size_value": "M", "stock_quantity": 4}]}, token=merch_tok)
    check("merchant creates product via RPC", st == 200, (st, prod_id))
    st, d = call("POST", "/rest/v1/rpc/merchant_save_product",
                 {"p_product_id": None, "p_sku": "SMK-2", "p_name": "Bad", "p_category_id": cat, "p_price": 10.001,
                  "p_sizes": [{"size_value": "M", "stock_quantity": 1}]}, token=merch_tok)
    check("INV-02 price 10.001 rejected with field-named message", st == 400 and d.get("message", "").startswith("price:"), (st, d))
    st, d = call("POST", "/rest/v1/rpc/merchant_save_product",
                 {"p_product_id": None, "p_sku": "SMK-3", "p_name": "Bad", "p_category_id": cat, "p_price": 10,
                  "p_sizes": [{"size_value": "M", "stock_quantity": 1.5}]}, token=merch_tok)
    check("INV-04 stock 1.5 rejected naming stock_quantity", st == 400 and d.get("message", "").startswith("stock_quantity:"), (st, d))
    check("SEC-15 error body has no SQL/stack text",
          isinstance(d, dict) and not any(w in json.dumps(d).lower() for w in ("select ", "plpgsql", "line ", "stack")), d)
    st, d = call("POST", "/rest/v1/products", {"store_id": store_id, "sku": "X", "name": "x", "category_id": cat, "price": 1}, token=merch_tok)
    check("direct product insert rejected", st in (401, 403), (st, d))

    # store pending -> catalog hides it; approve with an admin made by the operator path
    st, d = call("POST", "/rest/v1/rpc/catalog_search", {}, token=cust_tok)
    check("catalog hides PENDING store products", st == 200 and all(r["store_id"] != store_id for r in d), d)
    st, _ = call("PATCH", f"/rest/v1/profiles?id=eq.{adm_id}", {"role": "admin"}, **svc)   # operator (service role)
    check("operator (service role) can create an admin", st in (200, 204), st)
    st, d = call("POST", "/rest/v1/rpc/approve_store", {"p_store_id": store_id}, token=adm_tok)
    check("admin approves store", st in (200, 204), (st, d))
    st, d = call("POST", "/rest/v1/rpc/catalog_search", {"p_query": "smoke"}, token=cust_tok)
    ok = st == 200 and len(d) == 1 and d[0]["sizes"][0]["availability"] == "LOW_STOCK" and "stock_quantity" not in json.dumps(d)
    check("SEC-08 catalog shows VERIFIED product, availability only", ok, d)
    st, d = call("GET", "/rest/v1/products?select=id", token=adm_tok)
    check("SEC-05 admin sees no products", st == 200 and d == [], (st, d))

    # Storage: limits and path ownership (SEC-07, SEC-14)
    png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
    path = f"{store_id}/{prod_id}/front.png"
    st, d = call("POST", f"/storage/v1/object/product-images/{path}", token=merch_tok, raw=png, ctype="image/png")
    check("merchant uploads PNG to own product path", st == 200, (st, d))
    if st == 200:
        created_objects.append(("product-images", path))
    st, d = call("POST", f"/storage/v1/object/product-images/{store_id}/{prod_id}/big.png", token=merch_tok,
                 raw=png + b"\x00" * (2_500_000), ctype="image/png")
    check("SEC-14 2.5 MB PNG rejected", st in (400, 413), (st, d))
    st, d = call("POST", f"/storage/v1/object/product-images/{store_id}/{prod_id}/anim.gif", token=merch_tok,
                 raw=b"GIF89a" + b"\x00" * 32, ctype="image/gif")
    check("SEC-14 GIF rejected", st in (400, 415), (st, d))
    st, d = call("POST", f"/storage/v1/object/product-images/{store_id}/{prod_id}/evil.png", token=merch2_tok, raw=png, ctype="image/png")
    check("SEC-07 other merchant cannot upload into this store path", st in (400, 403), (st, d))
    wpath = f"{cust_id}/tee.jpg"
    st, d = call("POST", f"/storage/v1/object/wardrobe-images/{wpath}", token=cust_tok, raw=b"\xff\xd8\xff" + b"\x00" * 64, ctype="image/jpeg")
    check("customer uploads JPEG to own wardrobe folder", st == 200, (st, d))
    if st == 200:
        created_objects.append(("wardrobe-images", wpath))
    st, d = call("GET", f"/storage/v1/object/authenticated/wardrobe-images/{wpath}", token=adm_tok)
    check("admin cannot download a customer's wardrobe image", st in (400, 403, 404), (st, d))
finally:
    for bucket, p in created_objects:
        call("DELETE", f"/storage/v1/object/{bucket}/{p}", **svc)
    for uid in created_users:
        call("DELETE", f"/rest/v1/stores?merchant_user_id=eq.{uid}", **svc)
        call("DELETE", f"/auth/v1/admin/users/{uid}", **svc)

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
