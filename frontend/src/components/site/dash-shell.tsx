import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import type { ComponentType, ReactNode } from "react";
import { Bell, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useNotifications } from "@/lib/queries";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";

export type NavItem = { to: string; label: string; icon: ComponentType<{ className?: string }> };

export function DashShell({
  nav,
  brandLabel,
  children,
}: {
  nav: NavItem[];
  brandLabel: string;
  children?: ReactNode;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const roots = ["/app", "/merchant", "/admin"];
  const home = nav[0]?.to ?? "/";
  const notificationsPath = nav.find((n) => n.to.endsWith("/notifications"))?.to;
  const { data: notes = [] } = useNotifications();
  const unread = notes.filter((n) => !n.is_read).length;
  const initial = (profile?.full_name || profile?.email || "?").charAt(0).toUpperCase();

  async function handleSignOut() {
    await signOut(); // FR-009: ends the Supabase session, then leaves the protected area
    navigate({ to: "/login" });
  }
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[260px_1fr]">
        {/* Sidebar */}
        <aside className="hidden border-r border-hairline bg-surface/40 lg:flex lg:flex-col">
          <div className="flex items-center justify-between px-5 py-5">
            <Logo />
          </div>
          <div className="px-3 pb-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {brandLabel}
          </div>
          <nav className="flex-1 space-y-0.5 px-2">
            {nav.map((n) => {
              const active = path === n.to || (!roots.includes(n.to) && path.startsWith(n.to));
              const isRoot = roots.includes(n.to) && path === n.to;
              const isActive = active || isRoot;
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-white/[0.06] text-foreground"
                      : "text-muted-foreground hover:bg-white/[0.03] hover:text-foreground",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-emerald"
                    />
                  )}
                  <n.icon className={cn("h-4 w-4", isActive && "text-emerald")} />
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-hairline p-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-white/[0.03] hover:text-foreground"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </aside>

        {/* Main */}
        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-hairline bg-background/70 px-4 py-3 backdrop-blur-xl md:px-8">
            <div className="lg:hidden">
              <Logo />
            </div>
            <div className="ml-auto flex items-center gap-2">
              {notificationsPath && (
                <Link
                  to={notificationsPath}
                  aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
                  className="relative grid h-9 w-9 place-items-center rounded-full border border-hairline text-muted-foreground hover:bg-white/5 hover:text-foreground"
                >
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald" />
                  )}
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="grid h-9 w-9 place-items-center rounded-full border border-hairline text-muted-foreground hover:bg-white/5 hover:text-foreground lg:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>
              <Link
                to={home}
                aria-label="Home"
                className="ml-1 grid h-9 w-9 place-items-center rounded-full bg-emerald text-sm font-semibold text-emerald-foreground"
              >
                {initial}
              </Link>
            </div>
          </header>
          <nav
            aria-label={`${brandLabel} navigation`}
            className="flex gap-1 overflow-x-auto border-b border-hairline px-4 py-2 lg:hidden"
          >
            {nav.map((n) => {
              const isActive = path === n.to || (!roots.includes(n.to) && path.startsWith(n.to));
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs",
                    isActive
                      ? "bg-emerald/15 text-emerald"
                      : "text-muted-foreground hover:bg-white/5",
                  )}
                >
                  <n.icon className="h-3.5 w-3.5" />
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <main className="flex-1 px-4 py-6 md:px-8 md:py-10">{children ?? <Outlet />}</main>
        </div>
      </div>
    </div>
  );
}

/* -------- reusable page primitives -------- */

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        {eyebrow && (
          <div className="text-[11px] uppercase tracking-[0.18em] text-emerald">{eyebrow}</div>
        )}
        <h1 className="mt-1 font-display text-4xl leading-tight md:text-5xl">{title}</h1>
        {description && (
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function GlassCard({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("glass rounded-2xl p-6", className)}>{children}</div>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass grid place-items-center rounded-3xl p-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald/15 text-emerald">
        <span className="font-display text-2xl">∅</span>
      </div>
      <h3 className="mt-5 font-display text-2xl">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
