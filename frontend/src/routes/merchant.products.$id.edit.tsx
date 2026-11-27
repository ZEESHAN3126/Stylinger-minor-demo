import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, EmptyState } from "@/components/site/dash-shell";
import { ProductForm, saveWithImage, type ProductFormValue } from "@/components/site/product-form";
import { LoadState, errorToast } from "@/components/site/shared-pages";
import { useMyProduct, useSaveProduct } from "@/lib/queries";

export const Route = createFileRoute("/merchant/products/$id/edit")({
  head: () => ({ meta: [{ title: "Edit product — Stylinger" }] }),
  component: EditProduct,
});

function EditProduct() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: product, isLoading, error } = useMyProduct(id);
  const save = useSaveProduct();
  const [busy, setBusy] = useState(false);

  if (isLoading || error) return <LoadState isLoading={isLoading} error={error} />;
  if (!product)
    return (
      <EmptyState
        title="Product not found"
        description="It may have been archived or belongs to another store."
      />
    );
  if (product.status === "ARCHIVED")
    return (
      <EmptyState title="Archived product" description="Archived products cannot be edited." />
    );

  async function onSubmit(v: ProductFormValue) {
    setBusy(true);
    try {
      await saveWithImage(product!.store_id, v, (i) => save.mutateAsync(i));
      toast.success("Product updated.");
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
        title={`Edit ${product.name}`}
        description={`SKU ${product.sku}`}
      />
      <ProductForm
        key={product.id}
        initial={product}
        submitting={busy}
        submitLabel="Save changes"
        onSubmit={onSubmit}
      />
    </>
  );
}
