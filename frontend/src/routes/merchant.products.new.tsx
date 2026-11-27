import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, EmptyState } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { ProductForm, saveWithImage, type ProductFormValue } from "@/components/site/product-form";
import { LoadState, errorToast } from "@/components/site/shared-pages";
import { useMyStore, useSaveProduct } from "@/lib/queries";

export const Route = createFileRoute("/merchant/products/new")({
  head: () => ({ meta: [{ title: "Add product — Stylinger" }] }),
  component: NewProduct,
});

function NewProduct() {
  const navigate = useNavigate();
  const { data: store, isLoading, error } = useMyStore();
  const save = useSaveProduct();
  const [busy, setBusy] = useState(false);

  if (isLoading || error) return <LoadState isLoading={isLoading} error={error} />;
  if (!store) {
    return (
      <EmptyState
        title="Register your store first"
        description="Products belong to your store."
        action={
          <Button asChild className="rounded-full bg-emerald text-emerald-foreground">
            <Link to="/merchant/settings">Register store</Link>
          </Button>
        }
      />
    );
  }

  async function onSubmit(v: ProductFormValue) {
    setBusy(true);
    try {
      await saveWithImage(store!.id, v, (i) => save.mutateAsync(i));
      toast.success(`"${v.input.name}" added to your inventory.`);
      navigate({ to: "/merchant/inventory" });
    } catch (e) {
      errorToast(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Inventory"
        title="Add product"
        description="Name, SKU, category, a price above zero and at least one size are required."
      />
      <ProductForm submitting={busy} submitLabel="Create product" onSubmit={onSubmit} />
    </>
  );
}
