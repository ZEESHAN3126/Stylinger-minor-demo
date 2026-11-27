import { Link } from "@tanstack/react-router";
import { motion, useScroll, useMotionValueEvent } from "motion/react";
import { useState } from "react";
import { Menu, X, ArrowUpRight, User } from "lucide-react";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";

const links = [
  { to: "/#platform", label: "Platform" },
  { to: "/#how", label: "How it works" },
  { to: "/#merchants", label: "Merchants" },
  { to: "/#customers", label: "Customers" },
  { to: "/#faq", label: "FAQ" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();
  const { session, profile, loading } = useAuth();

  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));

  const isLoggedIn = !!session && !loading;
  const isOnboarded = isLoggedIn && profile?.onboarding_completed;

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled ? "px-3 pt-3" : "px-0 pt-0",
      )}
    >
      <div
        className={cn(
          "mx-auto flex items-center justify-between transition-all duration-500",
          scrolled
            ? "glass-strong max-w-5xl rounded-2xl px-4 py-2.5"
            : "max-w-7xl border-b border-transparent px-6 py-4",
        )}
      >
        <Logo />

        {/* Desktop nav links */}
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a
              key={l.to}
              href={l.to}
              className="rounded-full px-3.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-2 md:flex">
          {isOnboarded ? (
            <Button
              asChild
              size="sm"
              className="rounded-full bg-emerald text-emerald-foreground shadow-emerald hover:bg-emerald-glow"
            >
              <Link to="/early-access">
                <User className="mr-1.5 h-3.5 w-3.5" />
                My access
              </Link>
            </Button>
          ) : isLoggedIn ? (
            <Button
              asChild
              size="sm"
              className="rounded-full bg-emerald text-emerald-foreground shadow-emerald hover:bg-emerald-glow"
            >
              <Link to="/onboarding/role">Complete setup</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="rounded-full text-[13px]">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="rounded-full bg-emerald text-emerald-foreground shadow-emerald hover:bg-emerald-glow"
              >
                <Link to="/register">
                  Get early access <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="grid h-9 w-9 place-items-center rounded-full border border-hairline md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Menu"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-strong mx-3 mt-2 rounded-2xl p-4 md:hidden"
        >
          <div className="flex flex-col">
            {links.map((l) => (
              <a
                key={l.to}
                href={l.to}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:bg-white/5 hover:text-foreground"
              >
                {l.label}
              </a>
            ))}
            <div className="mt-2 flex gap-2 border-t border-hairline pt-3">
              {isOnboarded ? (
                <Button asChild size="sm" className="flex-1 rounded-full bg-emerald text-emerald-foreground">
                  <Link to="/early-access" onClick={() => setOpen(false)}>My access</Link>
                </Button>
              ) : isLoggedIn ? (
                <Button asChild size="sm" className="flex-1 rounded-full bg-emerald text-emerald-foreground">
                  <Link to="/onboarding/role" onClick={() => setOpen(false)}>Complete setup</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="ghost" size="sm" className="flex-1 rounded-full">
                    <Link to="/login" onClick={() => setOpen(false)}>Sign in</Link>
                  </Button>
                  <Button asChild size="sm" className="flex-1 rounded-full bg-emerald text-emerald-foreground">
                    <Link to="/register" onClick={() => setOpen(false)}>Get started</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </motion.header>
  );
}
