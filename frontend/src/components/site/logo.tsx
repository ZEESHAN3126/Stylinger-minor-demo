import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-emerald text-emerald-foreground shadow-emerald">
        <span className="font-display text-lg leading-none">S</span>
        <span className="absolute inset-0 rounded-lg ring-1 ring-inset ring-white/20" />
      </span>
      <span className="text-[15px] font-semibold tracking-tight">
        Stylinger<span className="text-emerald">.</span>
      </span>
    </Link>
  );
}
