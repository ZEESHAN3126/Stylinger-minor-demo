import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell } from "@/components/site/auth-shell";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Mail, RotateCcw } from "lucide-react";

export const Route = createFileRoute("/verify-email")({
  head: () => ({ meta: [{ title: "Verify your email — Stylinger" }] }),
  component: VerifyEmailPage,
  validateSearch: (search: Record<string, unknown>) => ({
    email: (search.email as string) ?? "",
  }),
});

function VerifyEmailPage() {
  const { email } = Route.useSearch();
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  async function resend() {
    if (!email) return;
    setResending(true);

    const redirectUrl = typeof window !== "undefined"
      ? `${window.location.origin}/auth/callback`
      : "/auth/callback";

    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });

    setResending(false);
    if (error) {
      toast.error("Could not resend email. Please try again.");
      return;
    }
    setResent(true);
    toast.success("Verification email resent!");
  }

  return (
    <AuthShell
      title="Check your inbox."
      subtitle="We sent you a verification link to activate your Stylinger account."
      footer={
        <>
          Wrong address?{" "}
          <Link to="/register" className="text-emerald hover:underline">
            Sign up again
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {/* Email illustration */}
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-hairline bg-surface/40 p-8 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-emerald/15 ring-8 ring-emerald/5">
            <Mail className="h-8 w-8 text-emerald" />
          </div>
          {email ? (
            <div>
              <p className="font-medium">
                Sent to{" "}
                <span className="text-emerald">{email}</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Click the link inside to verify your account and continue to Stylinger.
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Click the verification link we sent to your email to continue.
            </p>
          )}
        </div>

        {/* Steps */}
        <ol className="space-y-3">
          {[
            "Open the email from Stylinger",
            "Click \"Verify my email\"",
            "You'll be taken to choose your role",
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-foreground">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        {/* Resend */}
        <div className="border-t border-hairline pt-4">
          {resent ? (
            <p className="text-center text-sm text-emerald">
              ✓ Email resent successfully
            </p>
          ) : (
            <Button
              id="resend-verification"
              variant="outline"
              className="h-11 w-full rounded-full"
              onClick={resend}
              disabled={resending}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              {resending ? "Resending…" : "Resend verification email"}
            </Button>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Check your spam folder if you don't see the email within a few minutes.
        </p>
      </div>
    </AuthShell>
  );
}
