import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AuthShell } from "@/components/site/auth-shell";
import { AuthGuard } from "@/components/site/auth-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { completePasswordChange, passwordProblem } from "@/lib/api";
import { errorToast } from "@/components/site/shared-pages";

export const Route = createFileRoute("/admin_/change-password")({
  head: () => ({ meta: [{ title: "Change your password — Stylinger" }] }),
  component: () => (
    <AuthGuard>
      <ChangePassword />
    </AuthGuard>
  ),
});

/** FR-177: an operator-created administrator must replace the temporary password at first login. */
function ChangePassword() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem =
      password !== confirm
        ? "Passwords do not match."
        : passwordProblem(password, profile?.email ?? "");
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const { error: authError } = await supabase.auth.updateUser({ password });
      if (authError) throw authError;
      await completePasswordChange();
      await refreshProfile();
      toast.success("Password changed.");
      navigate({ to: "/admin" });
    } catch (err) {
      errorToast(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Set a new password."
      subtitle="Your account was created with a temporary password."
    >
      <form className="space-y-4" onSubmit={submit} noValidate>
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="cp-new">New password</Label>
          <Input
            id="cp-new"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cp-confirm">Confirm password</Label>
          <Input
            id="cp-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        <Button
          type="submit"
          disabled={busy}
          className="h-11 w-full rounded-full bg-emerald text-emerald-foreground"
        >
          {busy ? "Saving…" : "Change password"}
        </Button>
      </form>
    </AuthShell>
  );
}
