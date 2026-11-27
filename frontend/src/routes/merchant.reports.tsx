import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Download } from "lucide-react";
import { PageHeader, GlassCard, EmptyState } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { LoadState } from "@/components/site/shared-pages";
import { useMyProducts, useMyStore } from "@/lib/queries";
import { availabilityOf, formatINR } from "@/lib/api";

export const Route = createFileRoute("/merchant/reports")({
  head: () => ({ meta: [{ title: "Reports — Stylinger" }] }),
  component: Reports,
});

/**
 * FR-119..129: inventory summary, catalog summary, pricing overview and low-stock report,
 * computed from the merchant's own rows (RLS) so the values equal the database (NFR-058).
 * FR-131 (Could): CSV export of the low-stock report.
 */
function Reports() {
  const { data: store } = useMyStore();
  const { data: products = [], isLoading, error } = useMyProducts("ACTIVE");
  const threshold = store?.low_stock_threshold ?? 5;

  const r = useMemo(() => {
    const byCategory = new Map<string, { products: number; units: number }>();
    const prices: number[] = [];
    const low: { name: string; sku: string; size: string; qty: number }[] = [];
    let units = 0;
    for (const p of products) {
      const cat = p.categories?.name ?? "—";
      const total = p.product_sizes.reduce((t, s) => t + s.stock_quantity, 0);
      units += total;
      const c = byCategory.get(cat) ?? { products: 0, units: 0 };
      byCategory.set(cat, { products: c.products + 1, units: c.units + total });
      for (const s of p.product_sizes) {
        prices.push(Number(s.variant_price ?? p.price));
        if (availabilityOf(s.stock_quantity, threshold) !== "IN_STOCK")
          low.push({ name: p.name, sku: p.sku, size: s.size_value, qty: s.stock_quantity });
      }
    }
    const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
    return {
      units,
      byCategory: [...byCategory.entries()].sort((a, b) => b[1].products - a[1].products),
      min: prices.length ? Math.min(...prices) : null,
      max: prices.length ? Math.max(...prices) : null,
      avg,
      low: low.sort((a, b) => a.qty - b.qty),
    };
  }, [products, threshold]);

  function exportCsv() {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ["Product", "SKU", "Size", "Stock"],
      ...r.low.map((l) => [l.name, l.sku, l.size, l.qty]),
    ];
    const blob = new Blob([rows.map((row) => row.map(esc).join(",")).join("\n")], {
      type: "text/csv",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "low-stock-report.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (isLoading || error) return <LoadState isLoading={isLoading} error={error} />;
  if (products.length === 0)
    return (
      <EmptyState
        title="No data for reports"
        description="Add products to see inventory reports."
      />
    );

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="Inventory reports"
        description="Current state of your active catalog."
      />
      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Inventory summary
          </div>
          <div className="mt-2 font-display text-3xl">{products.length} products</div>
          <div className="text-sm text-muted-foreground">{r.units} units in stock</div>
        </GlassCard>
        <GlassCard>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Pricing overview (per size)
          </div>
          <div className="mt-2 text-sm">Lowest {formatINR(r.min)}</div>
          <div className="text-sm">Highest {formatINR(r.max)}</div>
          <div className="text-sm">
            Average {formatINR(r.avg === null ? null : Math.round(r.avg * 100) / 100)}
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Catalog by category
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {r.byCategory.map(([cat, v]) => (
              <li key={cat} className="flex justify-between">
                <span>{cat}</span>
                <span className="text-muted-foreground">
                  {v.products} · {v.units} units
                </span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
      <GlassCard className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <div className="font-medium">Low-stock report (≤ {threshold})</div>
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full border border-hairline"
            onClick={exportCsv}
            disabled={!r.low.length}
          >
            <Download className="mr-1 h-3.5 w-3.5" /> CSV
          </Button>
        </div>
        {r.low.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sizes at or below the threshold.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="py-1 font-normal">Product</th>
                <th className="py-1 font-normal">SKU</th>
                <th className="py-1 font-normal">Size</th>
                <th className="py-1 text-right font-normal">Stock</th>
              </tr>
            </thead>
            <tbody>
              {r.low.map((l) => (
                <tr key={`${l.sku}-${l.size}`} className="border-t border-hairline">
                  <td className="py-2">{l.name}</td>
                  <td className="py-2">{l.sku}</td>
                  <td className="py-2">{l.size}</td>
                  <td className="py-2 text-right">{l.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </GlassCard>
    </>
  );
}
