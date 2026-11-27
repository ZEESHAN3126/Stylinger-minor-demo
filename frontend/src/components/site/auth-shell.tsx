import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Logo } from "./logo";
import heroImage from "@/assets/hero.jpg";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <div className="relative flex flex-col justify-between px-6 py-8 md:px-14 md:py-10">
        <Logo />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto w-full max-w-md"
        >
          <div className="text-[11px] uppercase tracking-[0.18em] text-emerald">Stylinger</div>
          <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">{title}</h1>
          <p className="mt-3 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
        </motion.div>
        <div className="text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">← Back to site</Link>
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-tr from-background via-background/50 to-transparent" />
        <div className="absolute inset-x-10 bottom-10">
          <div className="glass-strong max-w-md rounded-2xl p-6">
            <div className="text-[10px] uppercase tracking-widest text-emerald">Merchant Dashboard Preview</div>
            <div className="mt-2 font-display text-2xl leading-tight">
              Stylinger helps clothing retailers organise inventory digitally and prepares the foundation for AI-powered customer experiences.
            </div>
            <div className="mt-4 text-xs text-muted-foreground">
              Manage inventory, organise products, and explore AI-powered insights from a single platform. This preview represents the direction of the Stylinger merchant experience.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
