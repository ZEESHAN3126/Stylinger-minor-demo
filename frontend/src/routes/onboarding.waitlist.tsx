import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/site/logo";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { track } from "@/lib/analytics";

export const Route = createFileRoute("/onboarding/waitlist")({
  head: () => ({ meta: [{ title: "Join Early Access — Stylinger" }] }),
  component: WaitlistPage,
});

function WaitlistPage() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const role = profile?.role ?? "customer";
  const isCustomer = role === "customer";

  // Shared fields
  const [city, setCity] = useState(profile?.city ?? "");
  const [referralCode, setReferralCode] = useState("");
  const [source, setSource] = useState("");

  // Customer fields
  const [firstName, setFirstName] = useState(profile?.first_name ?? "");
  const [lastName, setLastName] = useState(profile?.last_name ?? "");

  // Merchant fields
  const [storeName, setStoreName] = useState("");
  const [businessEmail, setBusinessEmail] = useState(profile?.email ?? "");
  const [businessPhone, setBusinessPhone] = useState(profile?.phone ?? "");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);

    // Client-side validation
    if (!isCustomer && !storeName.trim()) {
      setError("Store name is required.");
      return;
    }
    if (!isCustomer && !businessPhone.trim()) {
      setError("Business phone is required.");
      return;
    }

    setLoading(true);

    // Build profile update payload (store waitlist data in profiles table)
    const updatePayload: Record<string, unknown> = {
      city: city.trim() || null,
      onboarding_completed: true,
      preferences: {
        waitlist: {
          joined_at: new Date().toISOString(),
          referral_code: referralCode.trim() || null,
          source: source.trim() || null,
          ...(isCustomer
            ? {}
            : {
                store_name: storeName.trim(),
                business_email: businessEmail.trim(),
                business_phone: businessPhone.trim(),
              }),
        },
      },
    };

    // Update customer name fields if provided
    if (isCustomer) {
      if (firstName.trim()) updatePayload.first_name = firstName.trim();
      if (lastName.trim()) updatePayload.last_name = lastName.trim();
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", user.id);

    if (updateError) {
      setError("Something went wrong saving your details. Please try again.");
      setLoading(false);
      return;
    }

    track(isCustomer ? "customer_waitlist_joined" : "merchant_waitlist_joined", {
      city: city || undefined,
      has_referral: !!referralCode,
    });

    await refreshProfile();
    toast.success("You're on the list! 🎉");
    navigate({ to: "/early-access" });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
        <Logo />
        <div className="text-xs text-muted-foreground">Step 2 of 2</div>
      </div>

      <div className="mx-auto max-w-lg px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-8"
        >
          {/* Heading */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-emerald">
              {isCustomer ? "Customer Early Access" : "Merchant Early Access"}
            </div>
            <h1 className="mt-3 font-display text-4xl leading-tight">
              You're almost in.
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {isCustomer
                ? "Just a few details and you'll be on the early access list."
                : "Tell us about your store to join the merchant programme."}
            </p>
          </div>

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {isCustomer ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="wl-first">First name <span className="text-emerald">*</span></Label>
                    <Input
                      id="wl-first"
                      required
                      className="h-11"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wl-last">Last name <span className="text-emerald">*</span></Label>
                    <Input
                      id="wl-last"
                      required
                      className="h-11"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last name"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wl-city">City <span className="text-muted-foreground text-xs">(optional)</span></Label>
                  <Input
                    id="wl-city"
                    className="h-11"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="wl-store">Store name <span className="text-emerald">*</span></Label>
                  <Input
                    id="wl-store"
                    required
                    className="h-11"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. The Label Store"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wl-biz-email">Business email <span className="text-emerald">*</span></Label>
                  <Input
                    id="wl-biz-email"
                    type="email"
                    required
                    className="h-11"
                    value={businessEmail}
                    onChange={(e) => setBusinessEmail(e.target.value)}
                    placeholder="store@yourbrand.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wl-biz-phone">Business phone <span className="text-emerald">*</span></Label>
                  <Input
                    id="wl-biz-phone"
                    type="tel"
                    required
                    className="h-11"
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                    placeholder="+91 98000 00000"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wl-merch-city">City <span className="text-muted-foreground text-xs">(optional)</span></Label>
                  <Input
                    id="wl-merch-city"
                    className="h-11"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Delhi"
                  />
                </div>
              </>
            )}

            {/* Shared optional fields */}
            <div className="border-t border-hairline pt-4">
              <p className="mb-4 text-xs uppercase tracking-widest text-muted-foreground">
                Optional
              </p>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="wl-referral">Referral code</Label>
                  <Input
                    id="wl-referral"
                    className="h-11"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    placeholder="Have a code? Enter it here"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="wl-source">How did you hear about Stylinger?</Label>
                  <Input
                    id="wl-source"
                    className="h-11"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder="Instagram, friend, news article…"
                  />
                </div>
              </div>
            </div>

            <Button
              id="waitlist-submit"
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-full bg-emerald text-[15px] text-emerald-foreground shadow-emerald hover:bg-emerald-glow"
            >
              {loading
                ? "Joining…"
                : isCustomer
                  ? "Join Customer Early Access"
                  : "Join Merchant Early Access"}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
