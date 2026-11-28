import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { PageHeader, GlassCard } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadState, errorToast } from "@/components/site/shared-pages";
import { useMyProducts, useMyStore, useRegisterStore, useResubmitStore } from "@/lib/queries";
import { STORE_STATUS_LABEL, availabilityOf, formatINR, type StoreStatus } from "@/lib/api";

export const Route = createFileRoute("/merchant/")({
  head: () => ({ meta: [{ title: "Merchant dashboard — Stylinger" }] }),
  component: MerchantHome,
});

const STATUS_STYLE: Record<StoreStatus, string> = {
  VERIFIED: "border-emerald/40 bg-emerald/10 text-emerald-300",
  PENDING: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  REJECTED: "border-destructive/40 bg-destructive/10 text-destructive",
};

function QuickStoreRegistration() {
  const register = useRegisterStore();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Name is required.";
    if (!address.trim()) errs.address = "Address is required.";
    if (!area.trim()) errs.area = "Area is required.";
    if (!city.trim()) errs.city = "City is required.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await register.mutateAsync({
        name: name.trim(),
        address: address.trim(),
        area: area.trim(),
        city: city.trim(),
        phone: phone.trim() || null,
      });
      toast.success("Store application submitted. An administrator will review it.");
    } catch (err) {
      errorToast(err);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Onboarding"
        title="Register your store"
        description="Complete your store application below. Customers see your store once an administrator verifies it."
      />
      <GlassCard className="mb-6">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald/40 bg-emerald/10 px-3 py-1 text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> 1. Email verified
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-muted/40 px-3 py-1 font-medium">
            2. Submit store details
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline px-3 py-1 text-muted-foreground">
            3. Administrator approval
          </span>
        </div>
      </GlassCard>
      <form onSubmit={submit} noValidate>
        <GlassCard className="grid max-w-2xl gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="q-name">Store name *</Label>
            <Input
              id="q-name"
              value={name}
              aria-invalid={!!errors.name}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="q-area">Area *</Label>
            <Input
              id="q-area"
              value={area}
              aria-invalid={!!errors.area}
              onChange={(e) => setArea(e.target.value)}
            />
            {errors.area && <p className="text-xs text-destructive">{errors.area}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="q-address">Address *</Label>
            <Input
              id="q-address"
              value={address}
              aria-invalid={!!errors.address}
              onChange={(e) => setAddress(e.target.value)}
            />
            {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="q-city">City *</Label>
            <Input
              id="q-city"
              value={city}
              aria-invalid={!!errors.city}
              onChange={(e) => setCity(e.target.value)}
            />
            {errors.city && <p className="text-xs text-destructive">{errors.city}</p>}
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="q-phone">Phone number (optional)</Label>
            <Input id="q-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 md:col-span-2">
            <Link to="/merchant/settings" className="text-xs text-muted-foreground hover:underline">
              Need opening hours, tags, or description? Open full settings
            </Link>
            <Button
              type="submit"
              disabled={register.isPending}
              className="rounded-full bg-emerald px-6 text-emerald-foreground hover:bg-emerald-glow"
            >
              {register.isPending ? "Submitting…" : "Submit application"}
            </Button>
          </div>
        </GlassCard>
      </form>
    </>
  );
}

function MerchantHome() {
  const { data: store, isLoading, error } = useMyStore();
  const { data: products = [] } = useMyProducts("ACTIVE");
  const resubmit = useResubmitStore();

  if (isLoading || error) return <LoadState isLoading={isLoading} error={error} />;

  // FR-173: a merchant without a store can register directly from the dashboard.
  if (!store) return <QuickStoreRegistration />;

  const threshold = store.low_stock_threshold;
  const sizes = products.flatMap((p) => p.product_sizes.map((s) => ({ p, s })));
  const low = sizes.filter(({ s }) => availabilityOf(s.stock_quantity, threshold) === "LOW_STOCK");
  const out = sizes.filter(({ s }) => s.stock_quantity === 0);
  const totalUnits = sizes.reduce((t, { s }) => t + s.stock_quantity, 0);

  const stats = [
    { label: "Active products", value: products.length },
    { label: "Units in stock", value: totalUnits },
    { label: "Low-stock sizes", value: low.length },
    { label: "Out-of-stock sizes", value: out.length },
  ];

  const StatusIcon =
    store.verification_status === "VERIFIED"
      ? CheckCircle2
      : store.verification_status === "REJECTED"
        ? XCircle
        : Clock;

  return (
    <>
      <PageHeader
        eyebrow={store.name}
        title="Dashboard"
        description={`${store.area}, ${store.city ?? ""}`}
      />
      <GlassCard className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            Store application status
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${STATUS_STYLE[store.verification_status]}`}
            >
              <StatusIcon className="h-3.5 w-3.5" />
              {STORE_STATUS_LABEL[store.verification_status]}
            </span>
            <span className="text-xs text-muted-foreground">
              Submitted {new Date(store.submitted_at).toLocaleDateString("en-IN")}
            </span>
          </div>
          {store.verification_status === "REJECTED" && store.rejection_reason && (
            <p className="mt-2 text-sm text-destructive">Reason: {store.rejection_reason}</p>
          )}
          <p className="mt-1.5 text-sm text-muted-foreground">
            {store.verification_status === "VERIFIED"
              ? "Your store and its active products are visible to customers."
              : "Your store is hidden from customers until an administrator approves it. You can prepare your inventory meanwhile."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {store.verification_status === "REJECTED" && (
            <Button
              size="sm"
              className="rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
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
          <Button asChild variant="ghost" className="rounded-full border border-hairline">
            <Link to="/merchant/settings">Store settings</Link>
          </Button>
        </div>
      </GlassCard>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <GlassCard key={s.label}>
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
              {s.label}
            </div>
            <div className="mt-2 font-display text-4xl">{s.value}</div>
          </GlassCard>
        ))}
      </div>
      <GlassCard className="mt-6">
        <div className="mb-3 font-medium">Sizes at or below your threshold ({threshold})</div>
        {low.length + out.length === 0 ? (
          <p className="text-sm text-muted-foreground">No low-stock sizes.</p>
        ) : (
          <ul className="divide-y divide-hairline text-sm">
            {[...out, ...low].map(({ p, s }) => (
              <li key={s.id} className="flex justify-between py-2">
                <span>
                  {p.name} · {s.size_value}
                </span>
                <span className="text-muted-foreground">
                  {s.stock_quantity} left · {formatINR(s.variant_price ?? p.price)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </>
  );
}
