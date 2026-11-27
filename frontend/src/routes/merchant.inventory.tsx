import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Search, Plus, Pencil, Archive, Minus } from "lucide-react";
import { PageHeader, EmptyState, GlassCard } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { LoadState, errorToast } from "@/components/site/shared-pages";
import {
  useArchiveProduct,
  useCategories,
  useMyProducts,
  useMyStore,
  useSetSizeStock,
} from "@/lib/queries";
import { AVAILABILITY_LABEL, availabilityOf, formatINR, type Availability } from "@/lib/api";

export const Route = createFileRoute("/merchant/inventory")({
  head: () => ({ meta: [{ title: "Inventory — Stylinger" }] }),
  component: Inventory,
});

const pill: Record<Availability, string> = {
  IN_STOCK: "bg-emerald/15 text-emerald",
  LOW_STOCK: "bg-amber-500/15 text-amber-400",
  OUT_OF_STOCK: "bg-destructive/20 text-destructive",
};

function Inventory() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const { data: store } = useMyStore();
  const { data: categories = [] } = useCategories();
  const { data: products = [], isLoading, error } = useMyProducts("ACTIVE");
  const archive = useArchiveProduct();
  const setStock = useSetSizeStock();
  const threshold = store?.low_stock_threshold ?? 5;

  // FR-114/115: search by name or SKU, filter by category.
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (category === "all" || p.category_id === category) &&
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)),
    );
  }, [products, search, category]);

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Inventory"
        description="Stock is kept per size; the product total is the sum of its sizes."
        action={
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search by name or SKU"
                placeholder="Name or SKU"
                className="h-10 w-56 rounded-full pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger aria-label="Filter by category" className="h-10 w-40 rounded-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              asChild
              className="h-10 rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
            >
              <Link to="/merchant/products/new">
                <Plus className="mr-1 h-4 w-4" /> Add product
              </Link>
            </Button>
          </div>
        }
      />
      <LoadState isLoading={isLoading} error={error} />
      {!isLoading && !error && products.length === 0 && (
        <EmptyState
          title="No products yet"
          description="Add your first product to start your digital inventory."
        />
      )}
      {!isLoading && products.length > 0 && shown.length === 0 && (
        <EmptyState title="No products match" description="Try another name, SKU or category." />
      )}

      <div className="space-y-4">
        {shown.map((p) => {
          const total = p.product_sizes.reduce((t, s) => t + s.stock_quantity, 0);
          return (
            <GlassCard key={p.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    {p.categories?.name} · SKU {p.sku}
                  </div>
                  <div className="mt-1 font-medium">{p.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {formatINR(p.price)} {p.color ? `· ${p.color}` : ""} · Total stock {total}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    asChild
                    size="sm"
                    variant="ghost"
                    className="rounded-full border border-hairline"
                  >
                    <Link to="/merchant/products/$id/edit" params={{ id: p.id }}>
                      <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                    </Link>
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full border border-hairline"
                      >
                        <Archive className="mr-1 h-3.5 w-3.5" /> Archive
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Archive "{p.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                          It is hidden from customers immediately and permanently deleted after 90
                          days. Order records are not affected.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            archive.mutate(p.id, {
                              onSuccess: () => toast.success(`"${p.name}" archived.`),
                              onError: errorToast,
                            })
                          }
                        >
                          Archive
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {p.product_sizes
                  .slice()
                  .sort((a, b) =>
                    a.size_value.localeCompare(b.size_value, undefined, { numeric: true }),
                  )
                  .map((s) => {
                    const a = availabilityOf(s.stock_quantity, threshold);
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-xl border border-hairline px-3 py-2"
                      >
                        <div>
                          <div className="text-sm font-medium">{s.size_value}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {formatINR(s.variant_price ?? p.price)} ·{" "}
                            <span className={`rounded-full px-1.5 ${pill[a]}`}>
                              {AVAILABILITY_LABEL[a]}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            aria-label={`Decrease stock of size ${s.size_value}`}
                            disabled={s.stock_quantity === 0 || setStock.isPending}
                            onClick={() =>
                              setStock.mutate(
                                { sizeId: s.id, quantity: -1, delta: true },
                                { onError: errorToast },
                              )
                            }
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </Button>
                          <span className="w-8 text-center text-sm tabular-nums">
                            {s.stock_quantity}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            aria-label={`Increase stock of size ${s.size_value}`}
                            disabled={setStock.isPending}
                            onClick={() =>
                              setStock.mutate(
                                { sizeId: s.id, quantity: 1, delta: true },
                                { onError: errorToast },
                              )
                            }
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </>
  );
}
