import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { UploadCloud, Trash2 } from "lucide-react";
import { PageHeader, GlassCard } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LoadState, errorToast } from "@/components/site/shared-pages";
import {
  useMyStore,
  useRegisterStore,
  useResubmitStore,
  useUpdateStoreSettings,
} from "@/lib/queries";
import {
  STORE_STATUS_LABEL,
  publicImageUrl,
  uploadStoreLogo,
  validateImage,
  type Store,
} from "@/lib/api";

export const Route = createFileRoute("/merchant/settings")({
  head: () => ({ meta: [{ title: "Store settings — Stylinger" }] }),
  component: StoreSettings,
});

interface FormState {
  name: string;
  address: string;
  area: string;
  city: string;
  description: string;
  phone: string;
  opening_hours: string;
  tags: string;
  low_stock_threshold: string;
}

const KEY_FIELDS = ["name", "address", "area", "city"] as const;

function toForm(s: Store | null | undefined): FormState {
  return {
    name: s?.name ?? "",
    address: s?.address ?? "",
    area: s?.area ?? "",
    city: s?.city ?? "",
    description: s?.description ?? "",
    phone: s?.business_phone ?? "",
    opening_hours: s?.opening_hours ?? "",
    tags: (s?.tags ?? []).join(", "),
    low_stock_threshold: String(s?.low_stock_threshold ?? 5),
  };
}

/** FR-144: name/address/area/city not empty, threshold a whole number ≥ 0. */
function validate(f: FormState): Record<string, string> {
  const e: Record<string, string> = {};
  for (const k of KEY_FIELDS)
    if (!f[k].trim()) e[k] = `${k.charAt(0).toUpperCase()}${k.slice(1)} is required.`;
  if (!/^\d+$/.test(f.low_stock_threshold.trim()))
    e.low_stock_threshold = "Low-stock threshold must be a whole number of 0 or more.";
  return e;
}

function StoreSettings() {
  const { data: store, isLoading, error } = useMyStore();
  const register = useRegisterStore();
  const update = useUpdateStoreSettings();
  const resubmit = useResubmitStore();
  const [f, setF] = useState<FormState>(toForm(null));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoStatus, setLogoStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [logoProgress, setLogoProgress] = useState(0);
  const [logoError, setLogoError] = useState<string | null>(null);

  useEffect(() => setF(toForm(store)), [store]);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  if (isLoading || error) return <LoadState isLoading={isLoading} error={error} />;

  const tags = () =>
    f.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  const keyChanged = !!store && KEY_FIELDS.some((k) => (store[k] ?? "") !== f[k].trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate(f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      if (!store) {
        await register.mutateAsync({
          name: f.name.trim(),
          address: f.address.trim(),
          area: f.area.trim(),
          city: f.city.trim(),
          description: f.description.trim() || null,
          phone: f.phone.trim() || null,
          opening_hours: f.opening_hours.trim() || null,
          tags: tags(),
          low_stock_threshold: Number(f.low_stock_threshold),
        });
        toast.success("Store application submitted. An administrator will review it.");
      } else {
        const wasVerified = store.verification_status === "VERIFIED";
        const saved = await update.mutateAsync({
          storeId: store.id,
          settings: {
            name: f.name.trim(),
            address: f.address.trim(),
            area: f.area.trim(),
            city: f.city.trim(),
            description: f.description.trim() || null,
            business_phone: f.phone.trim() || null,
            opening_hours: f.opening_hours.trim() || null,
            tags: tags(),
            low_stock_threshold: Number(f.low_stock_threshold),
          },
        });
        toast.success(
          wasVerified && saved.verification_status === "PENDING"
            ? "Saved. Your store is Pending re-verification and hidden from customers until approved."
            : "Store settings saved.",
        );
      }
    } catch (err) {
      errorToast(err);
    }
  }

  const field = (
    k: keyof FormState,
    label: string,
    opts: { required?: boolean; textarea?: boolean; hint?: string } = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`s-${k}`}>
        {label}
        {opts.required ? " *" : ""}
      </Label>
      {opts.textarea ? (
        <Textarea
          id={`s-${k}`}
          rows={3}
          value={f[k]}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
        />
      ) : (
        <Input
          id={`s-${k}`}
          value={f[k]}
          aria-invalid={!!errors[k]}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
        />
      )}
      {opts.hint && <p className="text-[11px] text-muted-foreground">{opts.hint}</p>}
      {errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>}
    </div>
  );

  function handleLogoSelect(file: File | null) {
    setLogoError(null);
    setLogoStatus("idle");
    setLogoProgress(0);
    if (!file) {
      setLogoFile(null);
      return;
    }
    const problem = validateImage(file);
    if (problem) {
      setLogoFile(null);
      setLogoError(problem);
      setLogoStatus("error");
      return;
    }
    setLogoFile(file);
  }

  async function saveLogo() {
    if (!store || !logoFile) return;
    setLogoError(null);
    setLogoStatus("uploading");
    setLogoProgress(35);
    try {
      const path = await uploadStoreLogo(store.id, logoFile);
      setLogoProgress(75);
      await update.mutateAsync({
        storeId: store.id,
        settings: {
          name: store.name,
          address: store.address,
          area: store.area,
          city: store.city,
          description: store.description,
          business_phone: store.business_phone,
          opening_hours: store.opening_hours,
          tags: store.tags,
          low_stock_threshold: store.low_stock_threshold,
          logo_url: path,
        },
      });
      setLogoProgress(100);
      setLogoStatus("success");
      setLogoFile(null);
      toast.success("Store logo updated.");
    } catch (err) {
      setLogoProgress(0);
      setLogoStatus("error");
      const msg = err instanceof Error ? err.message : "Logo could not be uploaded.";
      setLogoError(msg);
      errorToast(err);
    }
  }

  async function removeLogo() {
    if (!store || !store.logo_url) return;
    setLogoError(null);
    setLogoStatus("uploading");
    setLogoProgress(50);
    try {
      await update.mutateAsync({
        storeId: store.id,
        settings: {
          name: store.name,
          address: store.address,
          area: store.area,
          city: store.city,
          description: store.description,
          business_phone: store.business_phone,
          opening_hours: store.opening_hours,
          tags: store.tags,
          low_stock_threshold: store.low_stock_threshold,
          logo_url: null,
        },
      });
      setLogoProgress(100);
      setLogoStatus("idle");
      setLogoFile(null);
      toast.success("Store logo removed.");
    } catch (err) {
      setLogoProgress(0);
      setLogoStatus("error");
      errorToast(err);
    }
  }

  const currentLogoUrl = logoPreview ?? publicImageUrl("store-logos", store?.logo_url ?? null);

  return (
    <>
      <PageHeader
        eyebrow="Store"
        title={store ? "Store settings" : "Register your store"}
        description={
          store
            ? "Changing the name, address, area or city of a Verified store sends it back for re-verification."
            : "Submit your store details. The store is Pending until an administrator approves it."
        }
      />
      {store && (
        <GlassCard className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
              Verification status
            </div>
            <div className="font-display text-2xl">
              {STORE_STATUS_LABEL[store.verification_status]}
            </div>
            {store.verification_status === "REJECTED" && store.rejection_reason && (
              <p className="mt-1 text-sm text-destructive">Reason: {store.rejection_reason}</p>
            )}
            {store.verification_status !== "VERIFIED" && (
              <p className="mt-1 text-sm text-muted-foreground">
                Your store is not visible to customers yet.
              </p>
            )}
          </div>
          {store.verification_status === "REJECTED" && (
            <Button
              className="rounded-full bg-emerald text-emerald-foreground"
              disabled={resubmit.isPending}
              onClick={() =>
                resubmit.mutate(undefined, {
                  onSuccess: () => toast.success("Application resubmitted."),
                  onError: errorToast,
                })
              }
            >
              Resubmit for review
            </Button>
          )}
        </GlassCard>
      )}
      {store && (
        <GlassCard className="mb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {currentLogoUrl ? (
                <img
                  src={currentLogoUrl}
                  alt={`${store.name} logo preview`}
                  className="h-16 w-16 rounded-2xl border border-hairline object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-hairline text-xs text-muted-foreground">
                  No logo
                </div>
              )}
              <div>
                <div className="text-sm font-medium">Store logo</div>
                <p className="text-xs text-muted-foreground">
                  JPEG or PNG, max 2 MB. Shown to customers on verified store listings.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Label
                htmlFor="store-logo-input"
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-hairline px-4 text-xs font-medium hover:bg-muted/40"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {logoFile ? "Change file" : "Choose image"}
              </Label>
              <input
                id="store-logo-input"
                type="file"
                accept="image/jpeg,image/png"
                className="sr-only"
                onChange={(e) => handleLogoSelect(e.target.files?.[0] ?? null)}
              />
              {logoFile && (
                <Button
                  type="button"
                  size="sm"
                  disabled={logoStatus === "uploading"}
                  onClick={saveLogo}
                  className="rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
                >
                  {logoStatus === "uploading" ? "Uploading…" : "Upload logo"}
                </Button>
              )}
              {store.logo_url && !logoFile && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={logoStatus === "uploading"}
                  onClick={removeLogo}
                  className="rounded-full border border-hairline text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
                </Button>
              )}
            </div>
          </div>
          {logoStatus === "uploading" && (
            <div className="space-y-1" role="status" aria-live="polite">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-emerald transition-all duration-300"
                  style={{ width: `${logoProgress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Uploading store logo…</p>
            </div>
          )}
          {logoStatus === "success" && (
            <p role="status" aria-live="polite" className="text-xs text-emerald-400">
              Store logo uploaded and saved.
            </p>
          )}
          {logoError && (
            <p role="alert" className="text-xs text-destructive">
              {logoError}
            </p>
          )}
        </GlassCard>
      )}
      <form onSubmit={submit} noValidate>
        <GlassCard className="grid gap-4 md:grid-cols-2">
          {field("name", "Store name", { required: true })}
          {field("area", "Area", { required: true })}
          {field("address", "Address", { required: true })}
          {field("city", "City", { required: true })}
          {field("phone", "Phone number")}
          {field("opening_hours", "Opening hours", { hint: "For example Mon–Sat 10:00–21:00" })}
          {field("tags", "Tags", { hint: "Comma separated" })}
          {field("low_stock_threshold", "Low-stock threshold", {
            hint: "Sizes at or below this quantity are marked Low stock (default 5).",
          })}
          <div className="md:col-span-2">
            {field("description", "Description", { textarea: true })}
          </div>
        </GlassCard>
        {keyChanged && store?.verification_status === "VERIFIED" && (
          <p role="status" className="mt-4 text-sm text-amber-400">
            Saving will send your store back to Pending for re-verification.
          </p>
        )}
        <div className="mt-6 flex justify-end">
          <Button
            type="submit"
            disabled={register.isPending || update.isPending}
            className="h-11 rounded-full bg-emerald px-8 text-emerald-foreground hover:bg-emerald-glow"
          >
            {store ? "Save settings" : "Submit application"}
          </Button>
        </div>
      </form>
    </>
  );
}
