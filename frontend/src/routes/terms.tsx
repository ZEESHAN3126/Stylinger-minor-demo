import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms & Conditions — Stylinger" }] }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 pt-32 pb-24">
        <div className="text-[11px] uppercase tracking-[0.18em] text-emerald">Legal</div>
        <h1 className="mt-3 font-display text-4xl md:text-5xl">Terms & Conditions</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: July 2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-foreground/80">
          <section>
            <h2 className="font-display text-xl text-foreground">1. Acceptance of Terms</h2>
            <p className="mt-3">
              By accessing and using Stylinger, you accept and agree to be bound by the
              terms and provision of this agreement. If you do not agree to abide by the
              above, please do not use this service.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-foreground">2. Early Access Programme</h2>
            <p className="mt-3">
              Stylinger is currently in Early Access. Features and functionalities are
              subject to change. Access to the platform is granted at our discretion
              and may be revoked if terms are violated.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-foreground">3. User Accounts</h2>
            <p className="mt-3">
              You are responsible for safeguarding your account credentials. Stylinger
              is not liable for any loss or damage arising from your failure to comply
              with this obligation.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-foreground">4. Governing Law</h2>
            <p className="mt-3">
              These terms are governed by the laws of India. Any disputes arising under
              these terms shall be subject to the exclusive jurisdiction of the courts
              of Mumbai, Maharashtra.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-foreground">5. Contact</h2>
            <p className="mt-3">
              For any terms-related questions, contact us at{" "}
              <a href="mailto:legal@stylinger.in" className="text-emerald hover:underline">
                legal@stylinger.in
              </a>
              .
            </p>
          </section>

          <div className="rounded-xl border border-hairline bg-surface/40 p-4 text-xs text-muted-foreground">
            This is a placeholder Terms & Conditions document. A full legal document will
            be published before public launch. If you have questions, email us at
            legal@stylinger.in.
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
