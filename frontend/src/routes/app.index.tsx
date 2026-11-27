import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, GlassCard } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useNotifications, useWardrobe } from "@/lib/queries";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [{ title: "Stylinger — Home" }] }),
  component: CustomerHome,
});

/** FR-016..020: dashboard with wardrobe counts per category and quick links. */
function CustomerHome() {
  const { profile } = useAuth();
  const { data: items = [] } = useWardrobe();
  const { data: notes = [] } = useNotifications();
  const counts = new Map<string, number>();
  for (const i of items) counts.set(i.category, (counts.get(i.category) ?? 0) + 1);

  const links = [
    {
      to: "/app/suggestions",
      title: "Get outfit suggestions",
      text: "Pick an occasion or weather.",
    },
    { to: "/app/catalog", title: "Browse products", text: "From verified local stores." },
    { to: "/app/scanner", title: "Scan a QR code", text: "See a product's sizes and prices." },
  ] as const;

  return (
    <>
      <PageHeader
        eyebrow="Welcome"
        title={`Hello${profile?.first_name ? `, ${profile.first_name}` : ""}`}
        description="Your wardrobe at a glance."
      />
      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Wardrobe items
          </div>
          <div className="mt-2 font-display text-4xl">{items.length}</div>
          {items.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Your wardrobe is empty</p>
          ) : (
            <ul className="mt-3 space-y-1 text-sm">
              {[...counts.entries()].map(([c, n]) => (
                <li key={c} className="flex justify-between">
                  <span>{c}</span>
                  <span className="text-muted-foreground">{n}</span>
                </li>
              ))}
            </ul>
          )}
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="mt-4 rounded-full border border-hairline"
          >
            <Link to="/app/wardrobe">Open wardrobe</Link>
          </Button>
        </GlassCard>
        <GlassCard>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Unread notifications
          </div>
          <div className="mt-2 font-display text-4xl">{notes.filter((n) => !n.is_read).length}</div>
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="mt-4 rounded-full border border-hairline"
          >
            <Link to="/app/notifications">View notifications</Link>
          </Button>
        </GlassCard>
        <div className="space-y-3">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="glass block rounded-2xl p-4 hover:bg-white/[0.03]"
            >
              <div className="font-medium">{l.title}</div>
              <div className="text-xs text-muted-foreground">{l.text}</div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
