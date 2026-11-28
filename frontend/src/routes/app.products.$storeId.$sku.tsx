import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, BookmarkPlus, Check, Store } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, GlassCard, PageHeader } from "@/components/site/dash-shell";
import { LoadState, errorToast } from "@/components/site/shared-pages";
import { Button } from "@/components/ui/button";
import { AVAILABILITY_LABEL, formatINR, publicImageUrl, type Availability } from "@/lib/api";
import { useAddWardrobeItem, useCatalogProduct } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/products/$storeId/$sku")({
  head: () => ({ meta: [{ title: "Product details — Stylinger" }] }),
  component: ProductDetail,
});

const availabilityTone: Record<Availability, string> = {
  IN_STOCK: "border-emerald/40 text-emerald",
  LOW_STOCK: "border-amber-500/40 text-amber-400",
  OUT_OF_STOCK: "border-hairline text-muted-foreground opacity-60",
};

/**
 * FR-043..054, FR-160, FR-171: Customer product detail view backed by catalog_product().
 * Shows only ACTIVE products of VERIFIED stores with availability labels (never quantities).
 */
function ProductDetail() {
  const { storeId, sku } = Route.useParams();
  const { data: product, isLoading, error } = useCatalogProduct(storeId, sku);
  const addWardrobe = useAddWardrobeItem();
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null);
  const [savedToWardrobe, setSavedToWardrobe] = useState(false);

  useEffect(() => {
    setSavedToWardrobe(false);
    if (!product?.sizes.length) {
      setSelectedSizeId(null);
      return;
    }
    const firstAvailable = product.sizes.find((s) => s.availability !== "OUT_OF_STOCK");
    setSelectedSizeId(firstAvailable?.size_id ?? null);
  }, [product]);

  if (isLoading || error) {
    return (
      <>
        <div className="mb-4">
          <Button asChild size="sm" variant="ghost" className="rounded-full border border-hairline">
            <Link to="/app/catalog">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to catalogue
            </Link>
          </Button>
        </div>
        <LoadState isLoading={isLoading} error={error} />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <div className="mb-4">
          <Button asChild size="sm" variant="ghost" className="rounded-full border border-hairline">
            <Link to="/app/catalog">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to catalogue
            </Link>
          </Button>
        </div>
        <EmptyState
          title="Product not available"
          description="This product may have been archived or belongs to a store that is not currently verified."
          action={
            <Button asChild className="rounded-full bg-emerald text-emerald-foreground">
              <Link to="/app/catalog">Browse products</Link>
            </Button>
          }
        />
      </>
    );
  }

  const img = publicImageUrl("product-images", product.image_ref);
  const selectedSize = product.sizes.find((s) => s.size_id === selectedSizeId) ?? null;
  const rangeText =
    product.min_price !== null &&
    product.max_price !== null &&
    product.min_price !== product.max_price
      ? `${formatINR(product.min_price)} – ${formatINR(product.max_price)}`
      : formatINR(product.min_price ?? product.base_price);
  const priceText = selectedSize ? formatINR(selectedSize.effective_price) : rangeText;
  const allOutOfStock =
    product.sizes.length > 0 && product.sizes.every((s) => s.availability === "OUT_OF_STOCK");

  async function handleSaveToWardrobe() {
    if (!product) return;
    try {
      await addWardrobe.mutateAsync({
        custom_item_name: product.name,
        category: product.category,
        color: product.color,
        size: selectedSize?.size_value ?? null,
      });
      setSavedToWardrobe(true);
      toast.success(`"${product.name}" saved to your wardrobe.`);
    } catch (err) {
      errorToast(err);
    }
  }

  return (
    <>
      <div className="mb-4">
        <Button asChild size="sm" variant="ghost" className="rounded-full border border-hairline">
          <Link to="/app/catalog">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to catalogue
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow={`${product.category} · ${product.store_name}`}
        title={product.name}
        description={`SKU ${product.sku}${product.color ? ` · ${product.color}` : ""}`}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="overflow-hidden p-0">
          <div className="aspect-[4/3] bg-gradient-to-br from-emerald/20 via-surface to-surface-2">
            {img ? (
              <img src={img} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No product image available
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                Price
              </div>
              <div className="mt-1 font-display text-3xl">{priceText}</div>
              {selectedSize && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Selected size: {selectedSize.size_value} ·{" "}
                  {AVAILABILITY_LABEL[selectedSize.availability]}
                </p>
              )}
            </div>

            {product.description && (
              <div>
                <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                  Description
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {product.description}
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                Select size
              </div>
              {product.sizes.length === 0 ? (
                <p className="text-sm text-muted-foreground">No sizes listed.</p>
              ) : (
                <div
                  role="radiogroup"
                  aria-label="Available sizes"
                  className="flex flex-wrap gap-2"
                >
                  {product.sizes.map((s) => {
                    const unavailable = s.availability === "OUT_OF_STOCK";
                    const selected = selectedSizeId === s.size_id;
                    return (
                      <button
                        key={s.size_id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={unavailable}
                        onClick={() => {
                          setSelectedSizeId(s.size_id);
                          setSavedToWardrobe(false);
                        }}
                        className={cn(
                          "rounded-xl border px-3.5 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald",
                          availabilityTone[s.availability],
                          selected &&
                            !unavailable &&
                            "border-emerald bg-emerald/15 text-foreground",
                          !selected && !unavailable && "hover:bg-white/5",
                          unavailable && "cursor-not-allowed line-through",
                        )}
                      >
                        <div className="font-medium">{s.size_value}</div>
                        <div className="text-[11px] opacity-90">
                          {AVAILABILITY_LABEL[s.availability]} · {formatINR(s.effective_price)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {allOutOfStock && (
                <p role="status" className="text-xs text-amber-400">
                  All sizes for this product are currently out of stock.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-4">
            <Button
              type="button"
              disabled={addWardrobe.isPending}
              onClick={handleSaveToWardrobe}
              className="rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
            >
              {savedToWardrobe ? (
                <>
                  <Check className="mr-1.5 h-4 w-4" /> Saved to wardrobe
                </>
              ) : (
                <>
                  <BookmarkPlus className="mr-1.5 h-4 w-4" />
                  {addWardrobe.isPending ? "Saving…" : "Save to wardrobe"}
                </>
              )}
            </Button>
            <Button asChild variant="ghost" className="rounded-full border border-hairline">
              <Link to="/app/catalog" search={{ store: product.store_id }}>
                <Store className="mr-1.5 h-4 w-4" /> More from {product.store_name}
              </Link>
            </Button>
          </div>
        </GlassCard>
      </div>
    </>
  );
}
