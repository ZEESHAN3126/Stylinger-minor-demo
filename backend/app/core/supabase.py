"""Thin async client for the Supabase HTTP APIs used by the backend (GoTrue + PostgREST RPC)."""
from typing import Any

import httpx

from app.core.config import settings

TIMEOUT = httpx.Timeout(10.0)


class SupabaseUnavailable(Exception):
    """Supabase could not be reached or answered unexpectedly."""


async def password_grant(email: str, password: str) -> httpx.Response:
    """GoTrue password sign-in. Returns the raw response (status decides the outcome)."""
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        try:
            return await client.post(
                f"{settings.supabase_url}/auth/v1/token",
                params={"grant_type": "password"},
                headers={"apikey": settings.supabase_anon_key},
                json={"email": email, "password": password},
            )
        except httpx.HTTPError as exc:
            raise SupabaseUnavailable() from exc


async def get_user(access_token: str) -> dict[str, Any] | None:
    """Validate an access token with GoTrue; None if invalid or expired."""
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        try:
            r = await client.get(
                f"{settings.supabase_url}/auth/v1/user",
                headers={"apikey": settings.supabase_anon_key, "Authorization": f"Bearer {access_token}"},
            )
        except httpx.HTTPError as exc:
            raise SupabaseUnavailable() from exc
    return r.json() if r.status_code == 200 else None


async def rpc(name: str, args: dict[str, Any], token: str | None = None) -> Any:
    """Call a PostgREST RPC. Default credentials: service role (lockout functions only)."""
    key = settings.supabase_service_role_key if token is None else settings.supabase_anon_key
    bearer = token or settings.supabase_service_role_key
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        try:
            r = await client.post(
                f"{settings.supabase_url}/rest/v1/rpc/{name}",
                headers={"apikey": key, "Authorization": f"Bearer {bearer}"},
                json=args,
            )
        except httpx.HTTPError as exc:
            raise SupabaseUnavailable() from exc
    if r.status_code >= 300:
        raise SupabaseUnavailable()
    return r.json() if r.content else None


async def select_own(table: str, query: str, token: str) -> list[dict[str, Any]]:
    """Read rows with the user's JWT, so RLS applies (SDD addendum A6)."""
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        try:
            r = await client.get(
                f"{settings.supabase_url}/rest/v1/{table}?{query}",
                headers={"apikey": settings.supabase_anon_key, "Authorization": f"Bearer {token}"},
            )
        except httpx.HTTPError as exc:
            raise SupabaseUnavailable() from exc
    if r.status_code >= 300:
        raise SupabaseUnavailable()
    return r.json()
