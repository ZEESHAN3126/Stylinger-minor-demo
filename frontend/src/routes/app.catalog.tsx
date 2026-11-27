import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { z } from "zod";
import { PageHeader, EmptyState } from "@/components/site/dash-shell";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadState } from "@/components/site/shared-pages";
import { CatalogProductCard } from "@/components/site/catalog-product-card";
import { useCatalog, useCategories } from "@/lib/queries";

const search = z.object({ store: z.string().optional(), q: z.string().optional() });

export const Route = createFileRoute("/app/catalog")({
  head: () => ({ meta: [{ title: "Browse products — Stylinger" }] }),
  validateSearch: search,
  component: Catalog,
});

/** FR-043..052: products of Verified stores only, search by name/SKU, filter by category. */
function Catalog() {
  const { store, q } = Route.useSearch();
  const [text, setText] = useState(q ?? "");
  const [query, setQuery] = useState(q ?? "");
  const [category, setCategory] = useState("all");
  const { data: categories = [] } = useCategories();
  const {
    data = [],
    isLoading,
    error,
  } = useCatalog({
    query,
    categoryId: category === "all" ? null : category,
    storeId: store ?? null,
  });

  useEffect(() => {
    const t = setTimeout(() => setQuery(text), 300);
    return () => clearTimeout(t);
  }, [text]);

  return (
    <>
      <PageHeader
        eyebrow="Shop local"
        title="Browse products"
        description="Products from verified stores near you. Availability is shown per size."
        action={
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search products by name or SKU"
                placeholder="Name or SKU"
                className="h-10 w-56 rounded-full pl-9"
                value={text}
                onChange={(e) => setText(e.target.value)}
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
          </div>
        }
      />
      <LoadState isLoading={isLoading} error={error} />
      {!isLoading && !error && data.length === 0 && (
        <EmptyState
          title="No products found"
          description="Try a different name, SKU or category."
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data.map((p) => (
          <CatalogProductCard key={p.product_id} p={p} />
        ))}
      </div>
    </>
  );
}
