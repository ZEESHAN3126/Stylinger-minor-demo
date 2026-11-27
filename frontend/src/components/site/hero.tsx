import { motion } from "motion/react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PhoneMockup } from "./phone-mockup";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { useEffect, useRef } from "react";

export function Hero() {
  const tracked = useRef(false);

  useEffect(() => {
    if (!tracked.current) {
      tracked.current = true;
      track("landing_page_view");
    }
  }, []);

  function handleCTA(location: string) {
    track("cta_clicked", { location });
  }

  return (
    <section className="relative overflow-hidden pt-32 pb-24 md:pt-40 md:pb-32">
      {/* Backdrop */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 grid-lines opacity-40" />
        <div className="absolute inset-x-0 top-0 h-[640px] bg-[var(--gradient-radial-emerald)] opacity-70" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-[var(--gradient-fade)]" />
      </div>

      <div className="mx-auto max-w-7xl px-6">
        <div className="grid items-center gap-16 lg:grid-cols-[1.15fr_1fr]">
          <div>
            {/* Beta badge */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-foreground/80"
            >
              <Sparkles className="h-3 w-3 text-emerald" />
              Now in early access · India
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.05 }}
              className="mt-6 font-display text-5xl leading-[1.02] tracking-tight md:text-7xl lg:text-[5.6rem]"
            >
              Turning every clothing store into an{" "}
              <span className="text-gradient-emerald italic">AI-powered</span> smart store.
            </motion.h1>

            {/* Subtext */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground"
            >
              Stylinger helps offline clothing retailers digitize their inventory and
              manage their store digitally — while giving customers a smarter,
              AI-assisted shopping experience across partnered stores.
            </motion.p>

            {/* CTA buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.25 }}
              className="mt-9 flex flex-wrap items-center gap-3"
            >
              <Button
                asChild
                size="lg"
                className="h-12 rounded-full bg-emerald px-6 text-[15px] text-emerald-foreground shadow-emerald hover:bg-emerald-glow"
              >
                <Link to="/register" onClick={() => handleCTA("hero_primary")}>
                  Join early access <ArrowUpRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="h-12 rounded-full border border-hairline px-6 text-[15px] hover:bg-white/5"
              >
                <a href="/#how" onClick={() => handleCTA("hero_secondary")}>
                  See how it works
                </a>
              </Button>
            </motion.div>

            {/* Stats / proof */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.5 }}
              className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-hairline pt-6"
            >
              {[
                { k: "Digital", v: "inventory management" },
                { k: "AI", v: "styling, being built" },
                { k: "Store", v: "analytics dashboard" },
              ].map((s) => (
                <div key={s.v}>
                  <div className="font-display text-2xl text-foreground">{s.k}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{s.v}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Phone mockup */}
          <div className="relative">
            <PhoneMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
