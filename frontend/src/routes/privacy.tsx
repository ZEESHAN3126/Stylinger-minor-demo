import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy — Stylinger" }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 pt-32 pb-24">
        <div className="text-[11px] uppercase tracking-[0.18em] text-emerald">Legal</div>
        <h1 className="mt-3 font-display text-4xl md:text-5xl">Privacy Policy</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: July 2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-foreground/80">
          <section>
            <h2 className="font-display text-xl text-foreground">1. Information We Collect</h2>
            <p className="mt-3">
              We collect information you provide directly to us when you create an account,
              join our waitlist, or contact us. This includes your name, email address,
              phone number, and any other information you choose to provide.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-foreground">2. How We Use Your Information</h2>
            <p className="mt-3">
              We use the information we collect to operate and improve our services,
              communicate with you about products, services and events offered by Stylinger,
              and to comply with legal obligations.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-foreground">3. Data Storage</h2>
            <p className="mt-3">
              Your data is stored securely using Supabase (PostgreSQL) with row-level
              security policies. All data is encrypted in transit and at rest.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-foreground">4. Contact</h2>
            <p className="mt-3">
              For any privacy-related questions, contact us at{" "}
              <a href="mailto:privacy@stylinger.in" className="text-emerald hover:underline">
                privacy@stylinger.in
              </a>
              .
            </p>
          </section>

          <div className="rounded-xl border border-hairline bg-surface/40 p-4 text-xs text-muted-foreground">
            This is a placeholder Privacy Policy. A full legal document will be
            published before public launch. If you have questions, email us at
            privacy@stylinger.in.
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
