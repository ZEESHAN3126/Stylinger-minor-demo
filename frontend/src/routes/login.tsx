import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "@/components/site/auth-shell";
import { GuestGuard } from "@/components/site/auth-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { apiUrl } from "@/lib/api";
import { track } from "@/lib/analytics";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — Stylinger" }] }),
  component: LoginPage,
});

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("reason") === "idle"
      ? "You were signed out after 30 minutes without activity. Please sign in again."
      : null,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Sign-in goes through the FastAPI proxy, which enforces the 5-attempt / 15-minute lockout
    // (FR-150) and returns one message for unknown e-mail and wrong password (FR-007).
    // Same origin in production (frontend and FastAPI share one Vercel domain, /api/* → backend);
    // a full URL only in local development (VITE_API_BASE_URL=http://localhost:8300).
    {
      let detail = "Sign-in is temporarily unavailable. Please try again.";
      try {
        const res = await fetch(apiUrl("/api/v1/auth/login"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });
        const body = await res.json().catch(() => ({}));
        if (res.ok) {
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: body.access_token,
            refresh_token: body.refresh_token,
          });
          if (!sessionError) detail = "";
        } else if (typeof body.detail === "string") {
          detail = body.detail;
        }
      } catch {
        /* network error: keep the generic message */
      }
      if (detail) {
        setError(detail);
        setLoading(false);
        return;
      }
    }

    track("login", { method: "email_password" });
    toast.success("Welcome back!");
    // Auth state change → AuthGuard / GuestGuard will redirect.
  }

  return (
    <GuestGuard>
      <AuthShell
        title="Welcome back."
        subtitle="Sign in to your Stylinger account."
        footer={
          <>
            Don't have an account?{" "}
            <Link to="/register" className="text-emerald hover:underline">
              Create one
            </Link>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && (
            <div
              role="alert"
              id="login-error"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              required
              autoComplete="email"
              className="h-11"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                to="/forgot-password"
                className="text-xs text-muted-foreground hover:text-emerald"
              >
                Forgot?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              placeholder="••••••••"
              required
              autoComplete="current-password"
              className="h-11"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <Button
            id="login-submit"
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
          >
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </AuthShell>
    </GuestGuard>
  );
}
