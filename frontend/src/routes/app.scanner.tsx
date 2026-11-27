import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, GlassCard } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CatalogProductCard } from "@/components/site/catalog-product-card";
import { catalogProduct, resolveQr, type CatalogProduct, type QrResult } from "@/lib/api";
import { errorToast } from "@/components/site/shared-pages";

export const Route = createFileRoute("/app/scanner")({
  head: () => ({ meta: [{ title: "QR scanner — Stylinger" }] }),
  component: Scanner,
});

const MESSAGES: Record<string, string> = {
  not_recognized: "This code is not recognized.",
  store_not_available: "This store is not available.",
  product_not_available: "This product is not available.",
};

/**
 * FR-055..061, FR-166, FR-171. Manual entry is always available (FR-060/061); a camera reader can
 * feed the same resolve function. A scan only shows information, it never starts a purchase.
 */
function Scanner() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<QrResult | null>(null);
  const [product, setProduct] = useState<CatalogProduct | null>(null);

  async function resolve(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setProduct(null);
    try {
      const r = await resolveQr(code.trim());
      setResult(r);
      if (r.result === "product") setProduct(await catalogProduct(r.store_id, r.sku));
    } catch (err) {
      errorToast(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="In store"
        title="QR scanner"
        description="Enter or paste the code printed on a Stylinger product or store QR."
      />
      <GlassCard className="max-w-xl">
        <form onSubmit={resolve} className="space-y-3">
          <Label htmlFor="qr-code">Code</Label>
          <Input
            id="qr-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="STYLINGER:PRODUCT:…"
          />
          <Button
            type="submit"
            disabled={busy || !code.trim()}
            className="rounded-full bg-emerald text-emerald-foreground"
          >
            {busy ? "Checking…" : "Look up"}
          </Button>
        </form>
      </GlassCard>
      <div className="mt-6 max-w-xl" aria-live="polite">
        {result && result.result in MESSAGES && (
          <GlassCard className="text-sm">{MESSAGES[result.result]}</GlassCard>
        )}
        {result?.result === "store" && (
          <GlassCard className="flex items-center justify-between text-sm">
            <span>Store found.</span>
            <Button asChild size="sm" className="rounded-full bg-emerald text-emerald-foreground">
              <Link to="/app/catalog" search={{ store: result.store_id }}>
                View products
              </Link>
            </Button>
          </GlassCard>
        )}
        {product && <CatalogProductCard p={product} />}
      </div>
    </>
  );
}
