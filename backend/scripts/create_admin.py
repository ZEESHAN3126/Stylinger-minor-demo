"""Operator script: create an administrator account (FR-177). Not part of the application.

The account is created already e-mail-verified with a temporary password and must change it at
first login (profiles.must_change_password). Runs with the service role key from the environment
(.env / .env.local). Refuses non-local Supabase URLs unless --allow-remote is given.

Usage:
    python scripts/create_admin.py admin@example.com [--allow-remote]
"""
import argparse
import secrets
import string
import sys
from pathlib import Path
from urllib.parse import urlparse

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.core.config import settings  # noqa: E402

LOCAL = {"127.0.0.1", "localhost", "host.docker.internal"}


def temp_password() -> str:
    """Meets FR-004: upper, lower, digit, symbol, 16 chars."""
    pool = string.ascii_letters + string.digits + "!@#$%^&*"
    while True:
        p = "".join(secrets.choice(pool) for _ in range(16))
        if all(any(c in s for c in p) for s in (string.ascii_uppercase, string.ascii_lowercase, string.digits, "!@#$%^&*")):
            return p


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("email")
    ap.add_argument("--allow-remote", action="store_true")
    a = ap.parse_args()
    if urlparse(settings.supabase_url).hostname not in LOCAL and not a.allow_remote:
        print("Refusing: SUPABASE_URL is not local (pass --allow-remote after approval).", file=sys.stderr)
        return 2
    h = {"apikey": settings.supabase_service_role_key, "Authorization": f"Bearer {settings.supabase_service_role_key}"}
    password = temp_password()
    r = httpx.post(f"{settings.supabase_url}/auth/v1/admin/users", headers=h,
                   json={"email": a.email, "password": password, "email_confirm": True})
    if r.status_code not in (200, 201):
        print(f"Create failed: {r.status_code} {r.text[:200]}", file=sys.stderr)
        return 1
    uid = r.json()["id"]
    r = httpx.patch(f"{settings.supabase_url}/rest/v1/profiles?id=eq.{uid}", headers={**h, "Prefer": "return=minimal"},
                    json={"role": "admin", "must_change_password": True})
    if r.status_code >= 300:
        print(f"Role update failed: {r.status_code} {r.text[:200]}", file=sys.stderr)
        return 1
    # Printed once for the operator to hand over through the agreed channel (G-20); not stored anywhere.
    print(f"Administrator created: {a.email}\nTemporary password: {password}\nThe password must be changed at first login.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
