import { motion } from "motion/react";
import {
  Sparkles, LayoutDashboard, Boxes, LineChart,
  Store, Shirt, Bell, ShieldCheck, Wand2,
} from "lucide-react";
import { track } from "@/lib/analytics";
import showcase2 from "@/assets/showcase-2.jpg";
import showcase3 from "@/assets/showcase-3.jpg";
import { faqs } from "@/lib/mock-data";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

/* ---------------- PLATFORM (was Features) ---------------- */

const platformFeatures = [
  {
    icon: Boxes,
    title: "Digital product catalog",
    body: "Digitize every SKU, size, and product in your store. Manage your entire catalog from one clean dashboard.",
  },
  {
    icon: LayoutDashboard,
    title: "Merchant dashboard",
    body: "A dedicated control center for your store — inventory, products, and performance in one place.",
  },
  {
    icon: LineChart,
    title: "Store analytics",
    body: "Understand which products are performing and where to focus your attention.",
  },
  {
    icon: Sparkles,
    title: "AI styling for customers",
    body: "Customers get personalized outfit recommendations connected to real products from real stores.",
  },
  {
    icon: Shirt,
    title: "Digital wardrobe",
    body: "Shoppers can build a personal digital wardrobe and discover fashion curated to their style.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by design",
    body: "Encrypted and audited. Your inventory data is yours — always.",
  },
];

export function Features() {
  return (
    <section id="platform" className="relative py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader eyebrow="Platform" title="Built for retailers and shoppers." />
        <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-hairline bg-hairline md:grid-cols-3">
          {platformFeatures.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.05 }}
              className="group relative bg-background p-8 transition-colors hover:bg-surface"
            >
              <div className="grid h-11 w-11 place-items-center rounded-xl border border-hairline bg-surface text-emerald">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-6 text-lg font-medium tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- HOW IT WORKS (simplified 3-step) ---------------- */

const steps = [
  {
    n: "01",
    title: "Retailers digitize their store",
    body: "Products, inventory, and catalog in one place — no spreadsheets, no complexity.",
  },
  {
    n: "02",
    title: "Stylinger connects the experience",
    body: "Products become easier to manage for merchants and easier to discover for shoppers.",
  },
  {
    n: "03",
    title: "Shoppers discover and style",
    body: "Customers discover relevant fashion from local stores and get personalized recommendations.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="relative overflow-hidden py-28">
      <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-30" />
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader eyebrow="How it works" title="Simple by design." />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="glass relative rounded-2xl p-8"
            >
              <div className="font-display text-5xl text-emerald">{s.n}</div>
              <div className="mt-5 text-base font-medium">{s.title}</div>
              <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- ONE PLATFORM, TWO SIDES (replaces Benefits + AI Showcase) ---------------- */

export function Benefits() {
  return (
    <section id="merchants" className="relative py-28 border-t border-hairline">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader eyebrow="Two sides" title="One platform. Two sides of fashion." />

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {/* Merchant card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
            className="glass group relative overflow-hidden rounded-3xl"
          >
            {/* Image */}
            <div className="relative aspect-[16/9] overflow-hidden">
              <img
                src={showcase2}
                alt="Merchant managing inventory"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
              <div className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/40 px-3 py-1 text-[10px] uppercase tracking-widest text-white backdrop-blur">
                For merchants
              </div>
            </div>

            {/* Content */}
            <div className="p-8">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-hairline bg-surface text-emerald">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-emerald">Merchant</div>
                  <h3 className="font-display text-2xl leading-tight">Digitize. Manage. Grow.</h3>
                </div>
              </div>
              <ul className="mt-6 space-y-3">
                {[
                  "Digital product catalog — every item in one place",
                  "Inventory management built for independent retailers",
                  "Store performance dashboard",
                  "Product insights to guide smarter decisions",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-foreground/80">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                    {b}
                  </li>
                ))}
              </ul>
              <a
                href="/register"
                id="two-sides-merchant-cta"
                onClick={() => track("cta_clicked", { location: "two_sides_merchant" })}
                className="mt-8 inline-flex items-center rounded-full bg-emerald px-5 py-2.5 text-sm font-medium text-emerald-foreground hover:bg-emerald-glow transition-colors"
              >
                Join as a Merchant
              </a>
            </div>
          </motion.div>

          {/* Customer card */}
          <motion.div
            id="customers"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="glass group relative overflow-hidden rounded-3xl"
          >
            {/* Image */}
            <div className="relative aspect-[16/9] overflow-hidden">
              <img
                src={showcase3}
                alt="Customer discovering fashion"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
              <div className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/40 px-3 py-1 text-[10px] uppercase tracking-widest text-white backdrop-blur">
                For customers
              </div>
            </div>

            {/* Content */}
            <div className="p-8">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-hairline bg-surface text-emerald">
                  <Shirt className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-emerald">Customer</div>
                  <h3 className="font-display text-2xl leading-tight">Discover. Style. Shop.</h3>
                </div>
              </div>
              <ul className="mt-6 space-y-3">
                {[
                  "Discover local fashion from independent retailers",
                  "Personalized styling connected to real products",
                  "Build your own digital wardrobe",
                  "Smarter shopping, curated to your taste",
                ].map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm text-foreground/80">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                    {b}
                  </li>
                ))}
              </ul>
              <a
                href="/register"
                id="two-sides-customer-cta"
                onClick={() => track("cta_clicked", { location: "two_sides_customer" })}
                className="mt-8 inline-flex items-center rounded-full border border-hairline px-5 py-2.5 text-sm font-medium text-foreground hover:bg-white/5 transition-colors"
              >
                Join as a Customer
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- VALUE PROPOSITION (replaces WhyMerchantFirst + Testimonials) ---------------- */

const valuePoints = [
  {
    icon: Store,
    title: "Great fashion is already out there",
    body: "India's independent clothing stores carry incredible products that are invisible to the online world. Stylinger gives them a digital presence.",
  },
  {
    icon: Boxes,
    title: "Infrastructure for retailers",
    body: "Merchants get the tools to manage their inventory, understand their products, and run their store without complexity.",
  },
  {
    icon: Wand2,
    title: "Smarter discovery for shoppers",
    body: "Customers get personalized styling built around real products from real stores — not generic recommendations.",
  },
  {
    icon: Bell,
    title: "Built for independent retailers",
    body: "Stylinger is designed for boutiques and independent stores — not enterprise chains. The tools fit how you actually run your business.",
  },
];

export function Testimonials() {
  return (
    <section className="relative py-28 border-t border-hairline">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[var(--gradient-radial-emerald)] opacity-20" />
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          eyebrow="Why Stylinger"
          title="Bringing offline fashion into the digital world."
        />
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mx-auto mt-6 max-w-2xl text-center text-base leading-relaxed text-muted-foreground"
        >
          Great fashion already exists inside local stores. Stylinger gives retailers the digital
          infrastructure to manage their products — and helps shoppers discover and connect with
          that inventory in a smarter way.
        </motion.p>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {valuePoints.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.07 }}
              className="glass flex flex-col rounded-3xl p-7"
            >
              <div className="grid h-11 w-11 place-items-center rounded-xl border border-hairline bg-surface text-emerald">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-6 text-base font-medium leading-snug">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */

export function FAQ() {
  return (
    <section id="faq" className="relative py-28">
      <div className="mx-auto max-w-4xl px-6">
        <SectionHeader eyebrow="FAQ" title="Everything you're probably wondering." />
        <Accordion type="single" collapsible className="mt-10 divide-y divide-hairline border-y border-hairline">
          {faqs.map((f, i) => (
            <AccordionItem key={i} value={`i${i}`} className="border-0">
              <AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-sm leading-relaxed text-muted-foreground">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

/* ---------------- CTA ---------------- */

export function CTA() {
  return (
    <section id="early-access" className="relative py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="glass-strong relative overflow-hidden rounded-[2rem] p-10 md:p-16">
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-70">
            <div className="absolute inset-0 bg-[var(--gradient-radial-emerald)]" />
          </div>
          <div className="max-w-2xl">
            <div className="text-[11px] uppercase tracking-[0.18em] text-emerald">Early Access · India</div>
            <h2 className="mt-4 font-display text-4xl leading-tight md:text-6xl">
              Be part of what's coming.
            </h2>
            <p className="mt-5 text-lg text-muted-foreground">
              Stylinger is currently in early access. Join now and help shape a platform
              built for independent fashion retailers and shoppers in India.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="/register"
                id="cta-section-merchant"
                onClick={() => track("cta_clicked", { location: "cta_section_merchant" })}
                className="inline-flex items-center rounded-full bg-emerald px-6 py-3 text-sm font-medium text-emerald-foreground hover:bg-emerald-glow transition-colors"
              >
                Join as a Merchant
              </a>
              <a
                href="/register"
                id="cta-section-customer"
                onClick={() => track("cta_clicked", { location: "cta_section_customer" })}
                className="inline-flex items-center rounded-full border border-hairline px-6 py-3 text-sm text-foreground hover:bg-white/5 transition-colors"
              >
                Join as a Customer
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- SECTION HEADER ---------------- */

function SectionHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="inline-flex items-center gap-2 rounded-full border border-hairline px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-emerald"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald" /> {eyebrow}
      </motion.div>
      <motion.h2
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.05 }}
        className="mt-5 font-display text-4xl leading-[1.05] tracking-tight md:text-6xl"
      >
        {title}
      </motion.h2>
    </div>
  );
}
