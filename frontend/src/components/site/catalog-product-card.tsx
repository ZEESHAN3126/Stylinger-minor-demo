import { Link } from "@tanstack/react-router";
import { GlassCard } from "@/components/site/dash-shell";
import {
  AVAILABILITY_LABEL,
  formatINR,
  publicImageUrl,
  type Availability,
  type CatalogProduct,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const tone: Record<Availability, string> = {
  IN_STOCK: "border-emerald/40 text-emerald",
  LOW_STOCK: "border-amber-500/40 text-amber-400",
  OUT_OF_STOCK: "border-hairline text-muted-foreground line-through",
};

/** FR-046..050: name, colour, image, ₹ effective price per size, availability label (never quantity). */
export function CatalogProductCard({ p }: { p: CatalogProduct }) {
  const img = publicImageUrl("product-images", p.image_ref);
  const priceText =
    p.min_price !== null && p.max_price !== null && p.min_price !== p.max_price
      ? `${formatINR(p.min_price)} – ${formatINR(p.max_price)}`
      : formatINR(p.min_price ?? p.base_price);
  return (
    <Link
      to="/app/products/$storeId/$sku"
      params={{ storeId: p.store_id, sku: p.sku }}
      aria-label={`View details for ${p.name}`}
      className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald"
    >
      <GlassCard className="h-full overflow-hidden p-0 transition-colors group-hover:border-emerald/40">
        <div className="aspect-[4/3] bg-gradient-to-br from-emerald/20 via-surface to-surface-2">
          {img && (
            <img src={img} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
          )}
        </div>
        <div className="space-y-2 p-4">
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            {p.category} · {p.store_name}
          </div>
          <div className="font-medium leading-tight group-hover:text-emerald">{p.name}</div>
          <div className="text-sm text-muted-foreground">
            {priceText}
            {p.color ? ` · ${p.color}` : ""}
          </div>
          {p.description && (
            <p className="line-clamp-2 text-xs text-muted-foreground">{p.description}</p>
          )}
          <ul className="flex flex-wrap gap-1.5" aria-label="Sizes">
            {p.sizes.map((s) => (
              <li
                key={s.size_id}
                title={`${AVAILABILITY_LABEL[s.availability]} · ${formatINR(s.effective_price)}`}
                className={cn("rounded-full border px-2 py-0.5 text-[11px]", tone[s.availability])}
              >
                {s.size_value} · {AVAILABILITY_LABEL[s.availability]}
              </li>
            ))}
          </ul>
        </div>
      </GlassCard>
    </Link>
  );
}
