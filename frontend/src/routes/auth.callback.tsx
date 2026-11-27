import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallback,
});

/**
 * /auth/callback
 *
 * Handles Supabase Auth redirects for:
 *   1. PKCE flow (?code=...)
 *   2. Token Hash / OTP verification (?token_hash=...&type=...)
 *   3. Implicit flow (#access_token=...&refresh_token=...)
 *   4. Recovery / Password Reset flows (?type=recovery or #type=recovery)
 *   5. Hash/Query Error handling (#error=access_denied&error_code=otp_expired)
 */
function AuthCallback() {
  const navigate = useNavigate();
  const [errorTitle, setErrorTitle] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function processCallback() {
      if (typeof window === "undefined") return;

      try {
        const hash = window.location.hash || "";
        const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
        const searchParams = new URLSearchParams(window.location.search || "");

        // ── 1. Check for explicit error in URL (hash or query) ─────────────────
        const err = hashParams.get("error") || searchParams.get("error");
        const errCode = hashParams.get("error_code") || searchParams.get("error_code");
        const errDesc =
          hashParams.get("error_description") || searchParams.get("error_description") || "";

        if (err || errCode) {
          // Before showing error, check if user is already logged in / verified
          const { data: sData } = await supabase.auth.getSession();
          if (cancelled) return;

          if (sData?.session) {
            // User is already verified & logged in! Continue to onboarding / early-access.
            await redirectUserBasedOnProfile(sData.session.user.id);
            return;
          }

          // Format clean user-facing error
          const readableDesc = decodeURIComponent(errDesc.replace(/\+/g, " "));
          setErrorTitle("Verification link expired");
          setErrorMessage(
            readableDesc ||
              "This email verification link is invalid or has already been used. Please request a new verification email.",
          );
          setLoading(false);
          return;
        }

        // ── 2. Handle PKCE Code Exchange (?code=...) ──────────────────────────
        const code = searchParams.get("code");
        if (code) {
          const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
          if (cancelled) return;

          if (exchangeErr) {
            console.warn("PKCE code exchange error:", exchangeErr.message);
            // Fallback: check if session was established anyway
            const { data: sCheck } = await supabase.auth.getSession();
            if (!sCheck?.session) {
              setErrorTitle("Verification code invalid");
              setErrorMessage(
                exchangeErr.message ||
                  "Could not exchange verification code. Please request a new link.",
              );
              setLoading(false);
              return;
            }
          }
        }

        // ── 3. Handle Token Hash / OTP Verification (?token_hash=...) ─────────
        const tokenHash = searchParams.get("token_hash");
        const otpType = searchParams.get("type");
        if (tokenHash) {
          const { error: otpErr } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: (otpType as any) || "email",
          });
          if (cancelled) return;

          if (otpErr) {
            console.warn("OTP verification error:", otpErr.message);
            const { data: sCheck } = await supabase.auth.getSession();
            if (!sCheck?.session) {
              setErrorTitle("Verification link expired");
              setErrorMessage(
                otpErr.message || "The verification token has expired or is invalid.",
              );
              setLoading(false);
              return;
            }
          }
        }

        // ── 4. Verify Session & Determine Destination ─────────────────────────
        const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();

        if (cancelled) return;

        if (sessionErr || !sessionData.session) {
          setErrorTitle("Authentication required");
          setErrorMessage(
            "We couldn't confirm your session from this link. Please log in or sign up again.",
          );
          setLoading(false);
          return;
        }

        const user = sessionData.session.user;

        // Check if this is a password recovery flow
        const isRecovery =
          otpType === "recovery" ||
          hashParams.get("type") === "recovery" ||
          hash.includes("type=recovery");

        if (isRecovery) {
          navigate({ to: "/reset-password" });
          return;
        }

        // Email verification successful
        track("email_verified", { user_id: user.id });

        // Redirect based on profile onboarding status
        await redirectUserBasedOnProfile(user.id);
      } catch (e: any) {
        console.error("Callback processing exception:", e);
        if (!cancelled) {
          setErrorTitle("Unexpected error");
          setErrorMessage(
            e?.message ||
              "An unexpected error occurred during verification. Please try logging in.",
          );
          setLoading(false);
        }
      }
    }

    async function redirectUserBasedOnProfile(userId: string) {
      if (cancelled) return;
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed, role, must_change_password")
          .eq("id", userId)
          .maybeSingle();

        if (cancelled) return;

        // Role homes: customer /app, merchant /merchant, admin /admin (FR-177 forced change first).
        if (profile?.role === "admin") {
          navigate({ to: profile.must_change_password ? "/admin/change-password" : "/admin" });
        } else if (profile?.onboarding_completed) {
          navigate({ to: profile.role === "merchant" ? "/merchant" : "/app" });
        } else {
          navigate({ to: "/onboarding/role" });
        }
      } catch {
        if (!cancelled) {
          navigate({ to: "/onboarding/role" });
        }
      }
    }

    processCallback();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (errorTitle) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md text-center space-y-5">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-destructive/15">
            <svg
              className="h-7 w-7 text-destructive"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div>
            <h1 className="font-display text-3xl">{errorTitle}</h1>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{errorMessage}</p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <Button
              asChild
              className="h-11 rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
            >
              <a href="/login">Sign in to your account</a>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-full">
              <a href="/register">Create a new account</a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 rounded-full border-2 border-emerald border-t-transparent animate-spin" />
        <p className="text-sm text-muted-foreground">Verifying your account…</p>
      </div>
    </div>
  );
}
