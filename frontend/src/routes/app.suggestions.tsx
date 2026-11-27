import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, GlassCard } from "@/components/site/dash-shell";
import { LoadState } from "@/components/site/shared-pages";
import { useOutfitLabels, useOutfits } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/suggestions")({
  head: () => ({ meta: [{ title: "Outfit suggestions — Stylinger" }] }),
  component: Suggestions,
});

/**
 * FR-033..042, FR-170, FR-175: pick one occasion/weather label; suggestions are computed by the
 * rule-based database function from your own wardrobe each time and never stored.
 */
function Suggestions() {
  const { data: labels = [], isLoading: labelsLoading, error: labelsError } = useOutfitLabels();
  const [label, setLabel] = useState<string | null>(null);
  const { data = [], isFetching, error } = useOutfits(label);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <PageHeader
        eyebrow="Rule-based styling"
        title="Outfit suggestions"
        description="Choose an occasion or weather. Every outfit fills each slot with an item from your wardrobe."
      />
      <LoadState isLoading={labelsLoading} error={labelsError} />
      <div className="mb-6 flex flex-wrap gap-2" role="radiogroup" aria-label="Occasion or weather">
        {labels.map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={label === l}
            onClick={() => {
              setLabel(l);
              setOpen(null);
            }}
            className={cn(
              "rounded-full border px-4 py-2 text-sm",
              label === l
                ? "border-emerald bg-emerald/15 text-emerald"
                : "border-hairline hover:bg-white/5",
            )}
          >
            {l}
          </button>
        ))}
      </div>
      {label && <LoadState isLoading={isFetching} error={error} />}
      {label && !isFetching && !error && data.length === 0 && (
        <GlassCard className="py-10 text-center text-sm">
          No outfit can be suggested from your current wardrobe. Add more items to your wardrobe.
        </GlassCard>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.map((o, i) => (
          <GlassCard key={i}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-display text-xl">{o.rule_name}</div>
                <span className="mt-1 inline-block rounded-full bg-emerald/15 px-2.5 py-0.5 text-xs text-emerald">
                  {o.label}
                </span>
              </div>
              <span
                className="text-xs text-muted-foreground"
                title="Matching rules: slots, colour and label"
              >
                Score {o.match_score}
              </span>
            </div>
            <ul className="mt-4 space-y-1.5 text-sm">
              {o.items.map((it) => (
                <li key={it.item_id} className="flex justify-between gap-2">
                  <span className="text-muted-foreground">{it.slot}</span>
                  <span>{it.name}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="mt-3 text-xs text-emerald hover:underline"
              onClick={() => setOpen(open === i ? null : i)}
            >
              {open === i ? "Hide details" : "Details"}
            </button>
            {open === i && (
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                {o.items.map((it) => (
                  <li key={it.item_id}>
                    {it.name}: {it.category}
                    {it.color ? `, ${it.color}` : ""}
                    {it.size ? `, size ${it.size}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </GlassCard>
        ))}
      </div>
    </>
  );
}
