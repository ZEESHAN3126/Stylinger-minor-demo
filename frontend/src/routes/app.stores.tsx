import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { PageHeader, GlassCard, EmptyState } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadState } from "@/components/site/shared-pages";
import { useVisibleStores } from "@/lib/queries";
import { publicImageUrl } from "@/lib/api";

export const Route = createFileRoute("/app/stores")({
  head: () => ({ meta: [{ title: "Stores — Stylinger" }] }),
  component: Stores,
});

/** FR-062..068, FR-160: Verified stores only. */
function Stores() {
  const [text, setText] = useState("");
  const [city, setCity] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setCity(text), 300);
    return () => clearTimeout(t);
  }, [text]);
  const { data = [], isLoading, error } = useVisibleStores(city);

  return (
    <>
      <PageHeader
        eyebrow="Discover"
        title="Stores"
        description="Verified local fashion stores. Locations are the addresses entered by each store; Stylinger does not calculate distance or check opening hours."
        action={
          <Input
            aria-label="Filter by city"
            placeholder="City"
            className="h-10 w-48 rounded-full"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        }
      />
      <LoadState isLoading={isLoading} error={error} />
      {!isLoading && !error && data.length === 0 && (
        <EmptyState title="No stores are available" description="No verified stores match yet." />
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.map((s) => {
          const logoUrl = publicImageUrl("store-logos", s.logo_url);
          return (
            <GlassCard key={s.store_id}>
              <div className="flex items-start gap-3">
                {logoUrl && (
                  <img
                    src={logoUrl}
                    alt={`${s.name} logo`}
                    className="h-12 w-12 shrink-0 rounded-xl border border-hairline object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-display text-2xl">{s.name}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />{" "}
                    {[s.address, s.area, s.city].filter(Boolean).join(", ")}
                  </div>
                </div>
              </div>
              {s.opening_hours && (
                <div className="mt-1 text-xs text-muted-foreground">Open {s.opening_hours}</div>
              )}
              {s.phone && <div className="text-xs text-muted-foreground">Phone {s.phone}</div>}
              {s.description && (
                <p className="mt-3 text-sm text-muted-foreground">{s.description}</p>
              )}
              {s.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {s.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-hairline px-2 py-0.5 text-[11px]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <Button
                asChild
                size="sm"
                variant="ghost"
                className="mt-4 rounded-full border border-hairline"
              >
                <Link to="/app/catalog" search={{ store: s.store_id }}>
                  View products
                </Link>
              </Button>
            </GlassCard>
          );
        })}
      </div>
    </>
  );
}
