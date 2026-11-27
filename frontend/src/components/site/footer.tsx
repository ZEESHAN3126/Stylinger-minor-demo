import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Logo } from "./logo";
import { Instagram, Linkedin, ArrowUpRight } from "lucide-react";

const company = [
  { label: "About Stylinger", href: "/#early-access" },
  { label: "Our Mission", href: "/#how" },
];

const product = [
  { label: "Customer Early Access", href: "/register" },
  { label: "Merchant Early Access", href: "/register" },
  { label: "Platform Features", href: "/#platform" },
  { label: "How It Works", href: "/#how" },
];

const resources = [
  { label: "FAQ", href: "/#faq" },
  { label: "Contact Us", href: "mailto:hello@stylinger.in" },
];

const legal = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Cookie Policy", href: "/privacy#cookies" },
  { label: "Security", href: "/#faq" },
];

const socials = [
  {
    label: "Instagram",
    href: "https://instagram.com/stylinger.in",
    icon: Instagram,
    handle: "@stylinger.in",
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/company/stylinger",
    icon: Linkedin,
    handle: "Stylinger",
  },
];

const cols = [
  { title: "Company", items: company },
  { title: "Product", items: product },
  { title: "Resources", items: resources },
  { title: "Legal", items: legal },
];

export function Footer() {
  return (
    <footer className="relative border-t border-hairline bg-surface/30">
      {/* Subtle gradient at top of footer */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald/30 to-transparent" />

      {/* Main footer grid */}
      <div className="mx-auto grid max-w-7xl gap-14 px-6 py-20 md:grid-cols-[1.6fr_repeat(4,1fr)]">
        {/* Brand column */}
        <div className="max-w-xs">
          <Logo />
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            Turning every clothing store into an AI-powered smart store. The future
            of offline fashion commerce starts here.
          </p>

          {/* CTA buttons */}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex items-center justify-center rounded-full bg-emerald px-4 py-2 text-[13px] font-medium text-emerald-foreground hover:bg-emerald-glow transition-colors"
            >
              Get early access
              <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Socials */}
          <div className="mt-6 space-y-2">
            {socials.map((s) => {
              const Icon = s.icon;
              return (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-sm text-muted-foreground transition-colors hover:text-emerald group"
                >
                  <Icon className="h-4 w-4 transition-colors group-hover:text-emerald" />
                  <span>{s.handle}</span>
                </a>
              );
            })}
          </div>
        </div>

        {/* Navigation columns */}
        {cols.map((col) => (
          <div key={col.title}>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {col.title}
            </div>
            <ul className="mt-4 space-y-3">
              {col.items.map((item) => (
                <li key={item.label}>
                  {item.href.startsWith("/") && !item.href.startsWith("/#") ? (
                    <Link
                      to={item.href as "/register" | "/privacy" | "/terms" | "/"}
                      className="text-sm text-foreground/70 transition-colors hover:text-emerald"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      href={item.href}
                      target={item.href.startsWith("mailto:") ? undefined : undefined}
                      className="text-sm text-foreground/70 transition-colors hover:text-emerald"
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Bottom bar */}
      <div className="border-t border-hairline">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-5 text-xs text-muted-foreground md:flex-row md:items-center">
          <div>
            © {new Date().getFullYear()} Stylinger Technologies Pvt. Ltd. All rights
            reserved.
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald" />
              All systems operational
            </span>
            <span>Made with obsession in Mumbai 🇮🇳</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
