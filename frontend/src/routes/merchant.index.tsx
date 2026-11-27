import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, GlassCard, EmptyState } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { LoadState } from "@/components/site/shared-pages";
import { useMyProducts, useMyStore } from "@/lib/queries";
import { STORE_STATUS_LABEL, availabilityOf, formatINR } from "@/lib/api";

export const Route = createFileRoute("/merchant/")({
  head: () => ({ meta: [{ title: "Merchant dashboard — Stylinger" }] }),
  component: MerchantHome,
});

function MerchantHome() {
  const { data: store, isLoading, error } = useMyStore();
  const { data: products = [] } = useMyProducts("ACTIVE");

  if (isLoading || error) return <LoadState isLoading={isLoading} error={error} />;

  // FR-173: a merchant without a Verified store sees the status first.
  if (!store) {
    return (
      <EmptyState
        title="Register your store"
        description="Submit your store details to start. Customers see your store once an administrator verifies it."
        action={
          <Button asChild className="rounded-full bg-emerald text-emerald-foreground">
            <Link to="/merchant/settings">Register store</Link>
          </Button>
        }
      />
    );
  }

  const threshold = store.low_stock_threshold;
  const sizes = products.flatMap((p) => p.product_sizes.map((s) => ({ p, s })));
  const low = sizes.filter(({ s }) => availabilityOf(s.stock_quantity, threshold) === "LOW_STOCK");
  const out = sizes.filter(({ s }) => s.stock_quantity === 0);
  const totalUnits = sizes.reduce((t, { s }) => t + s.stock_quantity, 0);

  const stats = [
    { label: "Active products", value: products.length },
    { label: "Units in stock", value: totalUnits },
    { label: "Low-stock sizes", value: low.length },
    { label: "Out-of-stock sizes", value: out.length },
  ];

  return (
    <>
      <PageHeader
        eyebrow={store.name}
        title="Dashboard"
        description={`${store.area}, ${store.city ?? ""}`}
      />
      <GlassCard className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Store status
          </div>
          <div className="font-display text-2xl">
            {STORE_STATUS_LABEL[store.verification_status]}
          </div>
          <p className="text-sm text-muted-foreground">
            {store.verification_status === "VERIFIED"
              ? "Your store and its active products are visible to customers."
              : "Your store is hidden from customers until it is Verified. You can prepare your inventory meanwhile."}
          </p>
        </div>
        <Button asChild variant="ghost" className="rounded-full border border-hairline">
          <Link to="/merchant/settings">Store settings</Link>
        </Button>
      </GlassCard>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <GlassCard key={s.label}>
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
              {s.label}
            </div>
            <div className="mt-2 font-display text-4xl">{s.value}</div>
          </GlassCard>
        ))}
      </div>
      <GlassCard className="mt-6">
        <div className="mb-3 font-medium">Sizes at or below your threshold ({threshold})</div>
        {low.length + out.length === 0 ? (
          <p className="text-sm text-muted-foreground">No low-stock sizes.</p>
        ) : (
          <ul className="divide-y divide-hairline text-sm">
            {[...out, ...low].map(({ p, s }) => (
              <li key={s.id} className="flex justify-between py-2">
                <span>
                  {p.name} · {s.size_value}
                </span>
                <span className="text-muted-foreground">
                  {s.stock_quantity} left · {formatINR(s.variant_price ?? p.price)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </>
  );
}
