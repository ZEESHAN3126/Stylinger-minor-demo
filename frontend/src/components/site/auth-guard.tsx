import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth, type Profile } from "@/lib/auth-context";
import type { ReactNode } from "react";

/**
 * Home of each role (SDD §2.2 enforcement: role check before every protected page).
 * An administrator with a temporary password goes to the forced change page first (FR-177).
 */
export function homePathFor(profile: Profile | null): string {
  if (!profile) return "/login";
  if (profile.role === "admin")
    return profile.must_change_password ? "/admin/change-password" : "/admin";
  if (profile.role === "merchant") return "/merchant";
  return "/app";
}

/**
 * General auth guard — only requires a valid session.
 * Use this for pages that need auth but no particular role.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const { session, loading, profileLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading || profileLoading) return;
    if (!session) navigate({ to: "/login" });
  }, [loading, profileLoading, session, navigate]);

  if (loading || profileLoading) return <AuthLoadingScreen />;
  if (!session) return null;
  return <>{children}</>;
}

/**
 * Redirects already-authenticated users away from guest-only pages (login, register)
 * to the home of their role.
 */
export function GuestGuard({ children }: { children: ReactNode }) {
  const { session, profile, loading, profileLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading || profileLoading) return;
    if (!session) return;
    navigate({ to: homePathFor(profile) });
  }, [loading, profileLoading, session, profile, navigate]);

  if (loading || profileLoading) return <AuthLoadingScreen />;
  if (session) return null;
  return <>{children}</>;
}

/**
 * Role guard for the /app (customer), /merchant and /admin areas (FR-010, FR-013, UI-012).
 * A user with another role is sent to their own home; RLS and the RPC role checks enforce
 * the same rule in the database, so this guard is a convenience, not the security boundary.
 */
export function RoleGuard({ role, children }: { role: Profile["role"]; children: ReactNode }) {
  const { session, profile, loading, profileLoading } = useAuth();
  const navigate = useNavigate();

  const allowed =
    !!session &&
    !!profile &&
    profile.role === role &&
    !(role === "admin" && profile.must_change_password);

  useEffect(() => {
    if (loading || profileLoading) return;
    if (!session) {
      navigate({ to: "/login" });
      return;
    }
    if (!allowed) navigate({ to: homePathFor(profile) });
  }, [loading, profileLoading, session, profile, allowed, navigate]);

  if (loading || profileLoading) return <AuthLoadingScreen />;
  if (!allowed) return null;
  return <>{children}</>;
}

/**
 * Kept for the early-access pages: authenticated + onboarding completed.
 */
export function OnboardedGuard({ children }: { children: ReactNode }) {
  const { session, profile, loading, profileLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading || profileLoading) return;
    if (!session) {
      navigate({ to: "/login" });
      return;
    }
    if (!profile || !profile.onboarding_completed) navigate({ to: "/onboarding/role" });
  }, [loading, profileLoading, session, profile, navigate]);

  if (loading || profileLoading) return <AuthLoadingScreen />;
  if (!session) return null;
  if (!profile || !profile.onboarding_completed) return null;
  return <>{children}</>;
}

// ─── Loading screen ───────────────────────────────────────────────────────────

export function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-emerald border-t-transparent" />
        <p className="text-sm text-muted-foreground">Loading Stylinger…</p>
      </div>
    </div>
  );
}
