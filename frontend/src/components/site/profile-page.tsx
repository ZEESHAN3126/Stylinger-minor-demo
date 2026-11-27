import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader, GlassCard } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { updateMyNames } from "@/lib/api";
import { errorToast } from "@/components/site/shared-pages";

const ROLE_LABEL = { customer: "Customer", merchant: "Merchant", admin: "Administrator" } as const;

/** FR-085..092 (G-15: editable fields limited to the names). Role and e-mail are read-only (FR-012). */
export function ProfilePage() {
  const { profile, user, refreshProfile } = useAuth();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFirst(profile?.first_name ?? "");
    setLast(profile?.last_name ?? "");
  }, [profile]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!first.trim()) errs.first = "First name is required.";
    if (first.length > 80 || last.length > 80) errs.last = "Names must be 80 characters or fewer.";
    setErrors(errs);
    if (Object.keys(errs).length || !user) return;
    setBusy(true);
    try {
      await updateMyNames(user.id, first.trim(), last.trim());
      await refreshProfile();
      toast.success("Profile updated.");
    } catch (err) {
      errorToast(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Account" title="Profile" />
      <GlassCard className="max-w-xl">
        <form onSubmit={save} noValidate className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pf-first">First name *</Label>
              <Input
                id="pf-first"
                value={first}
                onChange={(e) => setFirst(e.target.value)}
                aria-invalid={!!errors.first}
              />
              {errors.first && <p className="text-xs text-destructive">{errors.first}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-last">Last name</Label>
              <Input id="pf-last" value={last} onChange={(e) => setLast(e.target.value)} />
              {errors.last && <p className="text-xs text-destructive">{errors.last}</p>}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-email">E-mail</Label>
            <Input id="pf-email" value={profile?.email ?? ""} readOnly disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-role">Role</Label>
            <Input id="pf-role" value={profile ? ROLE_LABEL[profile.role] : ""} readOnly disabled />
            <p className="text-[11px] text-muted-foreground">Roles cannot be changed by users.</p>
          </div>
          <Button
            type="submit"
            disabled={busy}
            className="rounded-full bg-emerald text-emerald-foreground"
          >
            {busy ? "Saving…" : "Save"}
          </Button>
        </form>
      </GlassCard>
    </>
  );
}
