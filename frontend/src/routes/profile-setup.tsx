import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthShell } from "@/components/site/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/profile-setup")({
  head: () => ({ meta: [{ title: "Profile setup — Stylinger" }] }),
  component: ProfileSetup,
});

const styles = ["Minimal", "Editorial", "Streetwear", "Formal", "Bohemian", "Athleisure", "Vintage", "Luxury"];
const colors = ["#0A0A0A", "#F4F1EA", "#0E7C4A", "#7C6A50", "#B7433A", "#3B4D63", "#C9A24B", "#8A8A8A"];

function ProfileSetup() {
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string[]>(["Minimal", "Editorial"]);
  const [pickedColors, setPickedColors] = useState<string[]>(["#0A0A0A", "#0E7C4A"]);
  const toggle = (v: string, arr: string[], set: (a: string[]) => void) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <AuthShell title="Let's set your taste." subtitle="This tunes every AI suggestion to you. Change any time.">
      <form
        className="space-y-6"
        onSubmit={(e) => { e.preventDefault(); toast.success("Profile ready"); navigate({ to: "/app" }); }}
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Size (tops)</Label>
            <Input defaultValue="M" className="h-11" />
          </div>
          <div className="space-y-1.5">
            <Label>Size (bottoms)</Label>
            <Input defaultValue="32" className="h-11" />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Style DNA <span className="text-muted-foreground">(pick 2–4)</span></Label>
          <div className="flex flex-wrap gap-2">
            {styles.map((s) => {
              const on = picked.includes(s);
              return (
                <button type="button" key={s} onClick={() => toggle(s, picked, setPicked)}
                  className={"rounded-full border px-3.5 py-1.5 text-xs transition-all " +
                    (on ? "border-emerald bg-emerald/15 text-emerald" : "border-hairline text-foreground/80 hover:bg-white/5")}>
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Palette</Label>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => {
              const on = pickedColors.includes(c);
              return (
                <button type="button" key={c} onClick={() => toggle(c, pickedColors, setPickedColors)}
                  className={"relative h-9 w-9 rounded-full ring-1 ring-hairline transition-transform " + (on ? "scale-110 ring-2 ring-emerald" : "hover:scale-105")}
                  style={{ background: c }} />
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Budget per piece</Label>
            <span className="text-xs text-muted-foreground">₹2,000 – ₹18,000</span>
          </div>
          <Slider defaultValue={[6000]} max={40000} min={500} step={500} />
        </div>

        <Button className="h-11 w-full rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow">
          Save & enter Stylinger
        </Button>
      </form>
    </AuthShell>
  );
}
