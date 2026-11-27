import { motion } from "motion/react";
import { Sparkles, ScanLine, Shirt, MapPin } from "lucide-react";
import heroImage from "@/assets/hero.jpg";

export function PhoneMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      {/* Ambient glow */}
      <div className="absolute -inset-16 -z-10 rounded-full bg-emerald/20 blur-3xl" />

      {/* Phone frame */}
      <motion.div
        initial={{ y: 30, opacity: 0, rotateX: 10 }}
        animate={{ y: 0, opacity: 1, rotateX: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-[3rem] border border-white/10 bg-gradient-to-b from-white/10 to-white/[0.02] p-2 shadow-luxury"
      >
        <div className="relative overflow-hidden rounded-[2.6rem] bg-black">
          {/* Dynamic island */}
          <div className="absolute left-1/2 top-2 z-20 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />

          <div className="relative aspect-[9/19.5] w-full">
            <img
              src={heroImage}
              alt="Editorial portrait of a model in an emerald blazer"
              className="absolute inset-0 h-full w-full object-cover"
              width={1600}
              height={1800}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

            {/* Top status */}
            <div className="absolute inset-x-0 top-10 flex items-center justify-between px-6 text-[10px] font-medium tracking-widest text-white/70">
              <span>STYLINGER</span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald" /> LIVE
              </span>
            </div>

            {/* AI card */}
            <motion.div
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.7 }}
              className="glass-strong absolute left-4 right-4 top-1/2 -translate-y-1/2 rounded-2xl p-3.5"
            >
              <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-widest text-emerald">
                <Sparkles className="h-3 w-3" /> AI Suggestion
              </div>
              <div className="mt-2 font-display text-lg leading-tight text-white">
                Emerald blazer × cream silk shirt
              </div>
              <div className="mt-1 text-[11px] text-white/60">
                Built around pieces from your digital wardrobe
              </div>
              <div className="mt-3 flex gap-1.5">
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/80">14° · Overcast</span>
                <span className="rounded-full bg-emerald/20 px-2 py-0.5 text-[10px] text-emerald">Nearby store</span>
              </div>
            </motion.div>

            {/* Bottom nav */}
            <div className="glass-strong absolute inset-x-3 bottom-3 flex items-center justify-around rounded-2xl py-2.5">
              {[Shirt, ScanLine, Sparkles, MapPin].map((Icon, i) => (
                <button
                  key={i}
                  className={
                    "grid h-9 w-9 place-items-center rounded-xl transition-colors " +
                    (i === 1 ? "bg-emerald text-emerald-foreground" : "text-white/70 hover:text-white")
                  }
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating wardrobe chip */}
      <motion.div
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.9, duration: 0.6 }}
        className="glass-strong absolute -left-8 top-16 hidden rounded-2xl px-3 py-2 text-xs shadow-soft md:block"
      >
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Wardrobe</div>
        <div className="font-medium">12 pieces saved</div>
      </motion.div>

      <motion.div
        initial={{ x: 20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.6 }}
        className="glass-strong absolute -right-6 bottom-24 hidden rounded-2xl px-3 py-2 text-xs shadow-soft md:block"
      >
        <div className="text-[10px] uppercase tracking-widest text-emerald">AI styled</div>
        <div className="font-medium">New look ready</div>
      </motion.div>
    </div>
  );
}
