import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useEffect, useState, useRef } from "react";
import { OnboardedGuard } from "@/components/site/auth-guard";
import { useAuth } from "@/lib/auth-context";
import { track } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/logo";
import { Instagram, Linkedin, Share2, LogOut } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/early-access")({
  head: () => ({ meta: [{ title: "Early Access — Stylinger" }] }),
  component: EarlyAccessPage,
});

// Sparkle component for the celebration animation
function Sparkle({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  return (
    <motion.div
      className="pointer-events-none absolute rounded-full bg-emerald"
      style={{ left: `${x}%`, top: `${y}%`, width: size, height: size }}
      initial={{ scale: 0, opacity: 1 }}
      animate={{ scale: [0, 1, 0], opacity: [0, 1, 0], y: [-20, -60] }}
      transition={{ duration: 1.2, delay, ease: "easeOut" }}
    />
  );
}

const sparkles = Array.from({ length: 12 }, (_, i) => ({
  x: 10 + ((i * 7) % 80),
  y: 20 + ((i * 11) % 60),
  size: 4 + (i % 4) * 2,
  delay: i * 0.08,
}));

function EarlyAccessPage() {
  const { profile, signOut } = useAuth();
  const [shown, setShown] = useState(false);
  const hasTracked = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setShown(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (profile && !hasTracked.current) {
      hasTracked.current = true;
      track(
        profile.role === "merchant"
          ? "merchant_waitlist_joined"
          : "customer_waitlist_joined",
        { returning: true },
      );
    }
  }, [profile]);

  const isCustomer = profile?.role !== "merchant";
  const firstName = profile?.first_name ?? "there";

  async function share() {
    const text = "I just joined the early access waitlist for Stylinger — the AI-powered fashion platform. Join me!";
    const url = "https://stylinger.in";

    if (navigator.share) {
      try {
        await navigator.share({ title: "Stylinger Early Access", text, url });
      } catch {
        /* user cancelled */
      }
    } else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast.success("Link copied to clipboard!");
    }
  }

  async function handleSignOut() {
    await signOut();
    window.location.href = "/";
  }

  return (
    <OnboardedGuard>
      <div className="relative min-h-screen overflow-hidden bg-background">
        {/* Celebration sparkles */}
        {shown && sparkles.map((s, i) => <Sparkle key={i} {...s} />)}

        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-x-0 top-0 h-[640px] bg-[var(--gradient-radial-emerald)] opacity-50" />
          <div className="absolute inset-0 grid-lines opacity-20" />
        </div>

        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-4">
          <Logo />
          <button
            onClick={handleSignOut}
            id="early-access-signout"
            className="flex items-center gap-1.5 rounded-full border border-hairline px-3 py-1.5 text-xs text-muted-foreground hover:bg-white/5 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>

        {/* Main content */}
        <div className="mx-auto max-w-2xl px-6 py-12 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-10"
          >
            {/* Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
              className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-emerald/15 ring-8 ring-emerald/5"
            >
              <span className="text-5xl select-none">🎉</span>
            </motion.div>

            {/* Heading */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="space-y-3"
            >
              <div className="text-[11px] uppercase tracking-[0.18em] text-emerald">
                Early Access
              </div>
              <h1 className="font-display text-4xl leading-tight md:text-5xl lg:text-6xl">
                Welcome to Stylinger,
                <br />
                <span className="text-gradient-emerald italic">{firstName}.</span>
              </h1>
              <p className="mx-auto max-w-md text-base text-muted-foreground md:text-lg">
                You're one of the first people helping shape the future of fashion in India.
              </p>
            </motion.div>

            {/* Status card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.5 }}
              className="glass-strong mx-auto max-w-md rounded-2xl p-6 text-left"
            >
              <div className="flex items-center gap-3 border-b border-hairline pb-4">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald/15">
                  <span className="text-lg">{isCustomer ? "👗" : "🏪"}</span>
                </div>
                <div>
                  <div className="text-sm font-medium">
                    {isCustomer ? "Customer Early Access" : "Merchant Early Access"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Your position is reserved
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-1.5 rounded-full bg-emerald/15 px-2.5 py-1 text-xs font-medium text-emerald">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald" />
                  Active
                </div>
              </div>

              <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
                We're inviting members in batches and will keep you updated by email.
                {isCustomer
                  ? " You'll be among the first to discover AI-powered outfit suggestions and smart wardrobe management."
                  : " You'll get early access to our digital inventory system and merchant analytics platform."}
              </p>
            </motion.div>

            {/* What's next */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="space-y-3"
            >
              <div className="text-xs uppercase tracking-widest text-muted-foreground">
                While you wait
              </div>
              <div className="mx-auto grid max-w-md gap-3">
                {[
                  {
                    icon: "📸",
                    label: "Follow us on Instagram",
                    description: "@stylinger.in — behind the scenes & updates",
                    href: "https://instagram.com/stylinger.in",
                    id: "follow-instagram",
                  },
                  {
                    icon: "💼",
                    label: "Connect on LinkedIn",
                    description: "Stylinger — company news & milestones",
                    href: "https://linkedin.com/company/stylinger",
                    id: "follow-linkedin",
                  },
                ].map((item) => (
                  <a
                    key={item.id}
                    id={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-hairline p-4 text-left transition-colors hover:border-white/20 hover:bg-white/[0.02]"
                  >
                    <span className="text-2xl">{item.icon}</span>
                    <div>
                      <div className="text-sm font-medium">{item.label}</div>
                      <div className="text-xs text-muted-foreground">{item.description}</div>
                    </div>
                  </a>
                ))}
              </div>
            </motion.div>

            {/* Share CTA */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.65, duration: 0.5 }}
              className="flex flex-col items-center gap-3"
            >
              <Button
                id="share-stylinger"
                variant="outline"
                className="h-11 rounded-full px-6"
                onClick={share}
              >
                <Share2 className="mr-2 h-4 w-4" />
                Share Stylinger with friends
              </Button>
              <p className="text-xs text-muted-foreground">
                Help shape the future of fashion — share with 3 friends.
              </p>
            </motion.div>

            {/* Footer links */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.75, duration: 0.5 }}
              className="flex flex-wrap items-center justify-center gap-4 pt-4 text-xs text-muted-foreground"
            >
              <a href="https://instagram.com/stylinger.in" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-emerald transition-colors">
                <Instagram className="h-3.5 w-3.5" />
                Instagram
              </a>
              <a href="https://linkedin.com/company/stylinger" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-emerald transition-colors">
                <Linkedin className="h-3.5 w-3.5" />
                LinkedIn
              </a>
              <a href="/" className="hover:text-emerald transition-colors">← Back to site</a>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </OnboardedGuard>
  );
}
