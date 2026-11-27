import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { PageHeader, GlassCard } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { LoadState, errorToast } from "@/components/site/shared-pages";
import {
  useAddWardrobeItem,
  useCategories,
  useRemoveWardrobeItem,
  useUpdateWardrobeItem,
  useWardrobe,
} from "@/lib/queries";
import { uploadWardrobeImage, validateImage, wardrobeImageUrl, type WardrobeItem } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/wardrobe")({
  head: () => ({ meta: [{ title: "My Wardrobe — Stylinger" }] }),
  component: Wardrobe,
});

function WardrobeImage({ path, alt }: { path: string | null; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    wardrobeImageUrl(path).then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, [path]);
  return url ? <img src={url} alt={alt} className="h-full w-full object-cover" /> : null;
}

/** FR-022..032: own items only (RLS), add/edit/remove with confirmation, mandatory name + category (G-5). */
function Wardrobe() {
  const { user } = useAuth();
  const { data: items = [], isLoading, error } = useWardrobe();
  const { data: categories = [] } = useCategories();
  const [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState<WardrobeItem | "new" | null>(null);
  const remove = useRemoveWardrobeItem();

  const cats = useMemo(() => ["All", ...new Set(items.map((i) => i.category))], [items]);
  const shown = filter === "All" ? items : items.filter((i) => i.category === filter);

  return (
    <>
      <PageHeader
        eyebrow="Your closet"
        title="My Wardrobe"
        description="Your own clothes. Only you can see them."
        action={
          <Button
            className="rounded-full bg-emerald text-emerald-foreground hover:bg-emerald-glow"
            onClick={() => setEditing("new")}
          >
            <Plus className="mr-2 h-4 w-4" /> Add item
          </Button>
        }
      />
      <LoadState isLoading={isLoading} error={error} />
      {!isLoading && !error && items.length === 0 && (
        <GlassCard className="py-14 text-center">
          <p className="font-display text-2xl">Your wardrobe is empty</p>
        </GlassCard>
      )}
      {items.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs",
                filter === c
                  ? "border-emerald bg-emerald/15 text-emerald"
                  : "border-hairline text-foreground/80 hover:bg-white/5",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((w) => (
          <div key={w.id} className="glass overflow-hidden rounded-2xl">
            <div className="relative aspect-[4/5] bg-gradient-to-br from-emerald/25 via-surface to-surface-2">
              <WardrobeImage path={w.image_url} alt={w.custom_item_name} />
            </div>
            <div className="p-4">
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                {w.category}
              </div>
              <div className="mt-1 text-sm font-medium leading-tight">{w.custom_item_name}</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {[w.color, w.size && `Size ${w.size}`].filter(Boolean).join(" · ") || "—"}
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="rounded-full border border-hairline"
                  onClick={() => setEditing(w)}
                >
                  <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full border border-hairline"
                      aria-label={`Remove ${w.custom_item_name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove "{w.custom_item_name}"?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This removes the item from your wardrobe.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() =>
                          remove.mutate(w.id, {
                            onSuccess: () => toast.success("Item removed."),
                            onError: errorToast,
                          })
                        }
                      >
                        Remove
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>
        ))}
      </div>
      {editing && user && (
        <ItemDialog
          userId={user.id}
          item={editing === "new" ? null : editing}
          categoryNames={categories.map((c) => c.name)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function ItemDialog({
  userId,
  item,
  categoryNames,
  onClose,
}: {
  userId: string;
  item: WardrobeItem | null;
  categoryNames: string[];
  onClose: () => void;
}) {
  const add = useAddWardrobeItem();
  const update = useUpdateWardrobeItem();
  const [name, setName] = useState(item?.custom_item_name ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [color, setColor] = useState(item?.color ?? "");
  const [size, setSize] = useState(item?.size ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Name is required.";
    if (!category.trim()) errs.category = "Category is required.";
    if (file) {
      const p = validateImage(file);
      if (p) errs.image = p;
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const image_url = file ? await uploadWardrobeImage(userId, file) : (item?.image_url ?? null);
      const payload = {
        custom_item_name: name.trim(),
        category: category.trim(),
        color: color.trim() || null,
        size: size.trim() || null,
        image_url,
      };
      if (item) await update.mutateAsync({ id: item.id, item: payload });
      else await add.mutateAsync(payload);
      toast.success(item ? "Item updated." : "Item added to your wardrobe.");
      onClose();
    } catch (err) {
      errorToast(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Edit item" : "Add item"}</DialogTitle>
        </DialogHeader>
        <form id="wardrobe-form" onSubmit={save} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="w-name">Name *</Label>
            <Input
              id="w-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="w-category">Category *</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="w-category" aria-invalid={!!errors.category}>
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {[...new Set([...categoryNames, ...(item ? [item.category] : [])])].map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && <p className="text-xs text-destructive">{errors.category}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="w-color">Colour</Label>
              <Input id="w-color" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="w-size">Size</Label>
              <Input id="w-size" value={size} onChange={(e) => setSize(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="w-image">Image (JPEG or PNG, up to 2 MB)</Label>
            <Input
              id="w-image"
              type="file"
              accept="image/jpeg,image/png"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            {errors.image && <p className="text-xs text-destructive">{errors.image}</p>}
          </div>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="wardrobe-form"
            disabled={busy}
            className="bg-emerald text-emerald-foreground"
          >
            {busy ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
