import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { PageHeader, GlassCard, EmptyState } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { LoadState } from "@/components/site/shared-pages";
import { useMyProducts, useMyStore } from "@/lib/queries";

export const Route = createFileRoute("/merchant/qr")({
  head: () => ({ meta: [{ title: "QR codes — Stylinger" }] }),
  component: QrCodes,
});

/** FR-166 code format. FR-147 (Could): print the value with any QR generator. */
function QrCodes() {
  const { data: store, isLoading, error } = useMyStore();
  const { data: products = [] } = useMyProducts("ACTIVE");
  if (isLoading || error) return <LoadState isLoading={isLoading} error={error} />;
  if (!store)
    return <EmptyState title="No store yet" description="Register your store to get QR codes." />;

  const codes = [
    { label: `Store: ${store.name}`, value: `STYLINGER:STORE:${store.id}` },
    ...products.map((p) => ({
      label: `${p.name} (SKU ${p.sku})`,
      value: `STYLINGER:PRODUCT:${store.id}:${p.sku}`,
    })),
  ];

  return (
    <>
      <PageHeader
        eyebrow="QR"
        title="QR codes"
        description="Encode these values in a QR code. Customers scanning them see the store or product once your store is Verified."
      />
      <div className="space-y-3">
        {codes.map((c) => (
          <GlassCard
            key={c.value}
            className="flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="min-w-0">
              <div className="text-sm font-medium">{c.label}</div>
              <code className="break-all text-xs text-muted-foreground">{c.value}</code>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full border border-hairline"
              onClick={() =>
                navigator.clipboard.writeText(c.value).then(() => toast.success("Copied"))
              }
            >
              <Copy className="mr-1 h-3.5 w-3.5" /> Copy
            </Button>
          </GlassCard>
        ))}
      </div>
    </>
  );
}
