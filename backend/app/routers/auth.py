"""Authentication endpoints (SDD addendum A1/A6).

POST /api/v1/auth/login is the application's sign-in path. It adds what Supabase Auth on the Free
plan cannot do itself: per-account lockout after 5 consecutive failures for 15 minutes (FR-150),
with one generic message for unknown e-mail and wrong password (FR-007).
"""
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field

from app.core import supabase
from app.core.supabase import SupabaseUnavailable

router = APIRouter()

GENERIC = "Incorrect email or password."
LOCKED = "Your account is temporarily locked after too many failed sign-in attempts. Try again in 15 minutes."
UNVERIFIED = "Please verify your e-mail address before signing in."
UNAVAILABLE = "Sign-in is temporarily unavailable. Please try again."


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=256)


def _is_future(ts: str | None) -> bool:
    if not ts:
        return False
    return datetime.fromisoformat(ts.replace("Z", "+00:00")) > datetime.now(timezone.utc)


@router.post("/auth/login")
async def login(body: LoginRequest) -> dict[str, Any]:
    email = body.email.strip().lower()
    try:
        state = await supabase.rpc("auth_login_status", {"p_email": email})
        if state and state[0].get("is_locked"):
            raise HTTPException(status.HTTP_423_LOCKED, LOCKED)

        r = await supabase.password_grant(email, body.password)
        if r.status_code == 200:
            data = r.json()
            await supabase.rpc("auth_record_login_success", {"p_user_id": data["user"]["id"]})
            return {
                "access_token": data["access_token"],
                "refresh_token": data["refresh_token"],
                "expires_in": data.get("expires_in"),
                "token_type": data.get("token_type", "bearer"),
                "user": {"id": data["user"]["id"], "email": data["user"].get("email")},
            }

        err = r.json() if r.content else {}
        code = err.get("error_code") or err.get("code") or ""
        if code == "email_not_confirmed":
            raise HTTPException(status.HTTP_403_FORBIDDEN, UNVERIFIED)
        if r.status_code in (400, 401) or code == "invalid_credentials":
            result = await supabase.rpc("auth_record_login_failure", {"p_email": email})
            if result and _is_future(result[0].get("locked_until")):
                raise HTTPException(status.HTTP_423_LOCKED, LOCKED)
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, GENERIC)
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, UNAVAILABLE)
    except SupabaseUnavailable:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, UNAVAILABLE) from None


async def current_user(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    """Dependency: a valid Supabase access token in `Authorization: Bearer …`."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not signed in.")
    token = authorization.split(" ", 1)[1].strip()
    try:
        user = await supabase.get_user(token)
    except SupabaseUnavailable:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, UNAVAILABLE) from None
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not signed in.")
    user["_token"] = token
    return user


@router.get("/me")
async def me(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    """Role from profiles, read with the user's own JWT (RLS applies)."""
    try:
        rows = await supabase.select_own("profiles", f"select=id,role,must_change_password&id=eq.{user['id']}", user["_token"])
    except SupabaseUnavailable:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, UNAVAILABLE) from None
    if not rows:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found.")
    return {"id": rows[0]["id"], "email": user.get("email"), "role": rows[0]["role"],
            "must_change_password": rows[0]["must_change_password"]}
