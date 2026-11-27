import { useState } from "react";
import { GlassCard } from "@/components/site/dash-shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, UploadCloud } from "lucide-react";
import { useCategories } from "@/lib/queries";
import {
  publicImageUrl,
  saveProduct,
  uploadProductImage,
  validateImage,
  type MerchantProduct,
  type SaveProductInput,
} from "@/lib/api";
import { errorToast } from "@/components/site/shared-pages";

/** Strings while editing; parsed and validated on submit (the database validates again). */
interface SizeRow {
  size_value: string;
  stock_quantity: string;
  variant_price: string;
}

export interface ProductFormValue {
  input: SaveProductInput;
  imageFile: File | null;
}

type Errors = Record<string, string>;

const MONEY = /^\d+(\.\d{1,2})?$/;
const WHOLE = /^\d+$/;

/** FR-112: validate on the client too, naming the field (UI-005, NFR-053). */
function validate(v: {
  name: string;
  sku: string;
  category_id: string;
  price: string;
  sizes: SizeRow[];
}): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Name is required.";
  if (!v.sku.trim()) e.sku = "SKU is required.";
  if (!v.category_id) e.category = "Category is required.";
  if (!MONEY.test(v.price.trim()) || Number(v.price) <= 0)
    e.price = "Price must be greater than 0 with at most 2 decimal places.";
  if (v.sizes.length === 0) e.sizes = "Add at least one size with its stock quantity.";
  const seen = new Set<string>();
  v.sizes.forEach((s, i) => {
    const value = s.size_value.trim();
    if (!value) e[`size_${i}`] = "Size is required.";
    else if (seen.has(value)) e[`size_${i}`] = `Size "${value}" is listed twice.`;
    seen.add(value);
    if (!WHOLE.test(s.stock_quantity.trim()))
      e[`stock_${i}`] = "Stock must be a whole number of 0 or more.";
    if (
      s.variant_price.trim() &&
      (!MONEY.test(s.variant_price.trim()) || Number(s.variant_price) <= 0)
    )
      e[`vprice_${i}`] = "Variant price must be greater than 0 with at most 2 decimal places.";
  });
  return e;
}

export function ProductForm({
  initial,
  submitting,
  submitLabel,
  onSubmit,
}: {
  initial?: MerchantProduct | null;
  submitting: boolean;
  submitLabel: string;
  onSubmit: (v: ProductFormValue) => void;
}) {
  const { data: categories = [] } = useCategories();
  const [name, setName] = useState(initial?.name ?? "");
  const [sku, setSku] = useState(initial?.sku ?? "");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [color, setColor] = useState(initial?.color ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [sizes, setSizes] = useState<SizeRow[]>(
    initial?.product_sizes.length
      ? initial.product_sizes.map((s) => ({
          size_value: s.size_value,
          stock_quantity: String(s.stock_quantity),
          variant_price: s.variant_price === null ? "" : String(s.variant_price),
        }))
      : [{ size_value: "M", stock_quantity: "0", variant_price: "" }],
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  const total = sizes.reduce(
    (t, s) => t + (WHOLE.test(s.stock_quantity.trim()) ? Number(s.stock_quantity) : 0),
    0,
  );
  const currentImage = publicImageUrl("product-images", initial?.image_ref ?? null);

  function setSize(i: number, patch: Partial<SizeRow>) {
    setSizes((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate({ name, sku, category_id: categoryId, price, sizes });
    if (imageFile) {
      const problem = validateImage(imageFile);
      if (problem) errs.image = problem;
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({
      imageFile,
      input: {
        id: initial?.id ?? null,
        name: name.trim(),
        sku: sku.trim(),
        category_id: categoryId,
        price: Number(price),
        color: color.trim() || null,
        description: description.trim() || null,
        image_ref: initial?.image_ref ?? null,
        sizes: sizes.map((s) => ({
          size_value: s.size_value.trim(),
          stock_quantity: Number(s.stock_quantity),
          variant_price: s.variant_price.trim() ? Number(s.variant_price) : null,
        })),
      },
    });
  }

  const err = (k: string) =>
    errors[k] ? (
      <p id={`err-${k}`} className="text-xs text-destructive">
        {errors[k]}
      </p>
    ) : null;

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <GlassCard className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">Name *</Label>
              <Input
                id="p-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!errors.name}
              />
              {err("name")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-sku">SKU *</Label>
              <Input
                id="p-sku"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                aria-invalid={!!errors.sku}
              />
              {err("sku")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-category">Category *</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger id="p-category" aria-invalid={!!errors.category}>
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {err("category")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-price">Base price (₹) *</Label>
              <Input
                id="p-price"
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                aria-invalid={!!errors.price}
              />
              {err("price")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-color">Colour</Label>
              <Input
                id="p-color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Optional, one colour"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-desc">Description</Label>
            <Textarea
              id="p-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </GlassCard>

        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Sizes and stock *</div>
              <p className="text-xs text-muted-foreground">
                Stock is kept per size. Leave variant price empty to use the base price.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              className="rounded-full border border-hairline"
              onClick={() =>
                setSizes((r) => [...r, { size_value: "", stock_quantity: "0", variant_price: "" }])
              }
            >
              <Plus className="mr-1 h-4 w-4" /> Add size
            </Button>
          </div>
          {err("sizes")}
          {sizes.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] items-start gap-2">
              <div className="space-y-1">
                <Label htmlFor={`size-${i}`} className="text-xs">
                  Size
                </Label>
                <Input
                  id={`size-${i}`}
                  value={s.size_value}
                  onChange={(e) => setSize(i, { size_value: e.target.value })}
                />
                {err(`size_${i}`)}
              </div>
              <div className="space-y-1">
                <Label htmlFor={`stock-${i}`} className="text-xs">
                  Stock
                </Label>
                <Input
                  id={`stock-${i}`}
                  inputMode="numeric"
                  value={s.stock_quantity}
                  onChange={(e) => setSize(i, { stock_quantity: e.target.value })}
                />
                {err(`stock_${i}`)}
              </div>
              <div className="space-y-1">
                <Label htmlFor={`vprice-${i}`} className="text-xs">
                  Variant price (₹)
                </Label>
                <Input
                  id={`vprice-${i}`}
                  inputMode="decimal"
                  value={s.variant_price}
                  onChange={(e) => setSize(i, { variant_price: e.target.value })}
                />
                {err(`vprice_${i}`)}
              </div>
              <Button
                type="button"
                variant="ghost"
                aria-label={`Remove size ${s.size_value || i + 1}`}
                className="mt-6"
                disabled={sizes.length === 1}
                onClick={() => setSizes((r) => r.filter((_, j) => j !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <div className="border-t border-hairline pt-3 text-sm text-muted-foreground">
            Total stock (sum of sizes): <span className="font-medium text-foreground">{total}</span>
          </div>
        </GlassCard>
      </div>

      <div className="space-y-6">
        <GlassCard className="space-y-3">
          <div className="font-medium">Image</div>
          {currentImage && !imageFile && (
            <img
              src={currentImage}
              alt=""
              className="aspect-square w-full rounded-xl object-cover"
            />
          )}
          <label
            htmlFor="p-image"
            className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-hairline p-6 text-center text-xs text-muted-foreground hover:bg-white/5"
          >
            <UploadCloud className="h-6 w-6" />
            {imageFile ? imageFile.name : "JPEG or PNG, up to 2 MB"}
          </label>
          <input
            id="p-image"
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
          />
          {err("image")}
        </GlassCard>
        <Button
          type="submit"
          disabled={submitting}
          className="h-11 w-full rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
        >
          {submitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Save, upload the image under the product id, then store its path (FR-105..112, SRS 3.3.3). */
export async function saveWithImage(
  storeId: string,
  v: ProductFormValue,
  save: (i: SaveProductInput) => Promise<string>,
): Promise<string> {
  const id = await save(v.input);
  if (v.imageFile) {
    try {
      const path = await uploadProductImage(storeId, id, v.imageFile);
      await saveProduct({ ...v.input, id, image_ref: path });
    } catch (e) {
      errorToast(e);
    }
  }
  return id;
}
