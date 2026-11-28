import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "@/components/site/auth-shell";
import { GuestGuard } from "@/components/site/auth-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/analytics";
import { passwordProblem } from "@/lib/api";
import { ShoppingBag, Store } from "lucide-react";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Create account — Stylinger" }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  // FR-002/FR-012: role is chosen once, here. Administrator is never offered.
  const [role, setRole] = useState<"customer" | "merchant" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track when the page is loaded
  useEffect(() => {
    track("signup_started");
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!role) {
      setError("Role: choose Customer or Merchant.");
      return;
    }

    const problem = passwordProblem(password, email);
    if (problem) {
      setError(problem);
      return;
    }

    setLoading(true);

    const redirectUrl =
      typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : "/auth/callback";

    const { error: authError } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          role,
        },
        // Supabase will send a verification email.
        // After clicking the link → /auth/callback
        emailRedirectTo: redirectUrl,
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    track("signup_completed", { method: "email_password" });
    toast.success("Account created! Check your inbox to verify your email.");

    // Navigate to the "check your inbox" page.
    if (typeof window !== "undefined") {
      window.location.href = `/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`;
    }
  }

  return (
    <GuestGuard>
      <AuthShell
        title="Create your Stylinger."
        subtitle="One account for customers and boutiques."
        footer={
          <>
            Already with us?{" "}
            <Link to="/login" className="text-emerald hover:underline">
              Sign in
            </Link>
          </>
        }
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && (
            <div
              role="alert"
              id="register-error"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="reg-first">First name</Label>
              <Input
                id="reg-first"
                required
                className="h-11"
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reg-last">Last name</Label>
              <Input
                id="reg-last"
                required
                className="h-11"
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">I am a</legend>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { value: "customer", label: "Customer", icon: ShoppingBag },
                  { value: "merchant", label: "Merchant", icon: Store },
                ] as const
              ).map((r) => (
                <button
                  key={r.value}
                  id={`reg-role-${r.value}`}
                  type="button"
                  aria-pressed={role === r.value}
                  onClick={() => setRole(r.value)}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-sm transition-colors ${
                    role === r.value
                      ? "border-emerald bg-emerald/15 text-emerald"
                      : "border-hairline hover:bg-white/5"
                  }`}
                >
                  <r.icon className="h-4 w-4" /> {r.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {role === "merchant"
                ? "After verifying your email and signing in, you will submit your store details for administrator approval."
                : "Your role cannot be changed after registration."}
            </p>
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Email</Label>
            <Input
              id="reg-email"
              type="email"
              required
              className="h-11"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Password</Label>
            <Input
              id="reg-password"
              type="password"
              required
              className="h-11"
              placeholder="8+ chars, upper, lower, digit, symbol"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm">Confirm password</Label>
            <Input
              id="reg-confirm"
              type="password"
              required
              className="h-11"
              placeholder="Repeat your password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <Button
            id="register-submit"
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
          >
            {loading ? "Creating account…" : "Create account"}
          </Button>

          <p className="text-center text-[11px] text-muted-foreground">
            By continuing you agree to our{" "}
            <a href="/terms" className="hover:text-emerald underline">
              Terms
            </a>{" "}
            and acknowledge our{" "}
            <a href="/privacy" className="hover:text-emerald underline">
              Privacy Policy
            </a>
            .
          </p>
        </form>
      </AuthShell>
    </GuestGuard>
  );
}
