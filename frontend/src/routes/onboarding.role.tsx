import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/logo";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { track } from "@/lib/analytics";
import { ShoppingBag, Store } from "lucide-react";
import { AuthGuard, homePathFor } from "@/components/site/auth-guard";

export const Route = createFileRoute("/onboarding/role")({
  head: () => ({ meta: [{ title: "Choose your role — Stylinger" }] }),
  component: () => (
    <AuthGuard>
      <RoleSelectionPage />
    </AuthGuard>
  ),
});

const roles = [
  {
    value: "customer" as const,
    icon: ShoppingBag,
    title: "Customer",
    tagline: "Shop, discover & style",
    perks: [
      "AI-powered outfit suggestions",
      "Smart wardrobe management",
      "QR try-on & nearby stores",
    ],
    gradient: "from-emerald/20 to-emerald/5",
    border: "border-emerald/40",
    iconBg: "bg-emerald/15",
    iconColor: "text-emerald",
  },
  {
    value: "merchant" as const,
    icon: Store,
    title: "Merchant",
    tagline: "Digitize & grow your store",
    perks: ["Digital inventory management", "Real-time store analytics", "QR product catalogues"],
    gradient: "from-blue-500/20 to-blue-500/5",
    border: "border-blue-500/40",
    iconBg: "bg-blue-500/15",
    iconColor: "text-blue-400",
  },
];

function RoleSelectionPage() {
  const { user, refreshProfile, profile } = useAuth();
  const navigate = useNavigate();
  // FR-012: the role was fixed at registration and the database rejects any change,
  // so this page only confirms it. (The old version wrote profiles.role here.)
  const selected = profile?.role && profile.role !== "admin" ? profile.role : null;
  const [loading, setLoading] = useState(false);

  async function handleContinue() {
    if (!user || !profile) return;
    if (profile.role === "admin") {
      navigate({ to: homePathFor(profile) });
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({ onboarding_completed: true })
      .eq("id", user.id);
    if (error) {
      toast.error("Something went wrong. Please try again.");
      setLoading(false);
      return;
    }
    track("role_selected", { role: profile.role });
    await refreshProfile();
    navigate({ to: homePathFor(profile) });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
        <Logo />
        <div className="text-xs text-muted-foreground">Step 1 of 2</div>
      </div>

      <div className="mx-auto max-w-2xl px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-10"
        >
          {/* Heading */}
          <div className="text-center">
            <div className="text-[11px] uppercase tracking-[0.18em] text-emerald">
              Welcome to Stylinger
            </div>
            <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">
              How will you use Stylinger?
            </h1>
            <p className="mt-3 text-muted-foreground">
              This is the role you chose when you registered.
            </p>
          </div>

          {/* Role cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {roles.map((role) => {
              const Icon = role.icon;
              const isSelected = selected === role.value;
              return (
                <button
                  key={role.value}
                  id={`role-${role.value}`}
                  type="button"
                  disabled={!isSelected}
                  aria-pressed={isSelected}
                  className={`relative w-full rounded-2xl border p-6 text-left transition-all duration-200 ${
                    isSelected
                      ? `${role.border} bg-gradient-to-br ${role.gradient} ring-1 ${role.border}`
                      : "border-hairline hover:border-white/20 hover:bg-white/[0.02]"
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="role-check"
                      className="absolute right-4 top-4 grid h-6 w-6 place-items-center rounded-full bg-emerald"
                    >
                      <svg
                        className="h-3.5 w-3.5 text-emerald-foreground"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </motion.div>
                  )}

                  <div
                    className={`mb-4 grid h-12 w-12 place-items-center rounded-xl ${role.iconBg}`}
                  >
                    <Icon className={`h-6 w-6 ${role.iconColor}`} />
                  </div>

                  <div className="font-display text-2xl">{role.title}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{role.tagline}</div>

                  <ul className="mt-4 space-y-2">
                    {role.perks.map((perk) => (
                      <li
                        key={perk}
                        className="flex items-center gap-2 text-sm text-muted-foreground"
                      >
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          {/* CTA */}
          <div className="flex justify-center">
            <Button
              id="role-continue"
              disabled={!selected || loading}
              onClick={handleContinue}
              className="h-12 rounded-full bg-emerald px-10 text-[15px] text-emerald-foreground shadow-emerald hover:bg-emerald-glow"
            >
              {loading ? "Saving…" : "Continue"}
            </Button>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Roles are fixed after registration. Contact support if this is wrong.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
