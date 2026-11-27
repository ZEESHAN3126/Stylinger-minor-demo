import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader, GlassCard, EmptyState } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { LoadState, errorToast } from "@/components/site/shared-pages";
import { useReviewStore, useStoreApplications } from "@/lib/queries";
import { STORE_STATUS_LABEL, type StoreApplication, type StoreStatus } from "@/lib/api";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Store applications — Stylinger" }] }),
  component: Applications,
});

/**
 * FR-154..168, FR-172: applications of e-mail-verified merchants; approve/reject only from Pending.
 * The database enforces the same transitions (FR-168) and the e-mail condition (FR-172).
 */
function Applications() {
  const [status, setStatus] = useState<StoreStatus | "ALL">("PENDING");
  const { data = [], isLoading, error } = useStoreApplications(status === "ALL" ? null : status);
  const review = useReviewStore();
  const [rejecting, setRejecting] = useState<StoreApplication | null>(null);
  const [reason, setReason] = useState("");

  function approve(a: StoreApplication) {
    review.mutate(
      { storeId: a.store_id, decision: "approve" },
      { onSuccess: () => toast.success(`"${a.store_name}" is now Verified.`), onError: errorToast },
    );
  }

  function confirmReject() {
    if (!rejecting) return;
    const a = rejecting;
    review.mutate(
      { storeId: a.store_id, decision: "reject", reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success(`"${a.store_name}" rejected. The merchant has been notified.`);
          setRejecting(null);
          setReason("");
        },
        onError: errorToast,
      },
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Administrator"
        title="Store applications"
        description="Only applications whose merchant has verified their e-mail are listed."
        action={
          <Select value={status} onValueChange={(v) => setStatus(v as StoreStatus | "ALL")}>
            <SelectTrigger aria-label="Filter by status" className="h-10 w-44 rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="VERIFIED">Verified</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
              <SelectItem value="ALL">All</SelectItem>
            </SelectContent>
          </Select>
        }
      />
      <LoadState isLoading={isLoading} error={error} />
      {!isLoading && !error && data.length === 0 && (
        <EmptyState title="No applications" description="Nothing to review in this list." />
      )}
      <div className="space-y-4">
        {data.map((a) => (
          <GlassCard key={a.store_id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="font-display text-2xl">{a.store_name}</div>
                <div className="text-sm text-muted-foreground">
                  {[a.address, a.area, a.city].filter(Boolean).join(", ")}
                </div>
                <div className="mt-2 text-sm">
                  Merchant: {a.merchant_name ?? "—"} ·{" "}
                  <span className="text-muted-foreground">{a.merchant_email}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  Submitted {new Date(a.submitted_at).toLocaleString("en-IN")}
                </div>
                {a.description && (
                  <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{a.description}</p>
                )}
                {a.rejection_reason && (
                  <p className="mt-2 text-sm text-destructive">
                    Rejection reason: {a.rejection_reason}
                  </p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="rounded-full border border-hairline px-3 py-1 text-xs">
                  {STORE_STATUS_LABEL[a.verification_status]}
                </span>
                {a.verification_status === "PENDING" && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="rounded-full bg-emerald text-emerald-foreground"
                      disabled={review.isPending}
                      onClick={() => approve(a)}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-full border border-hairline"
                      disabled={review.isPending}
                      onClick={() => setRejecting(a)}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject "{rejecting?.store_name}"?</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reject-reason">Reason for the merchant</Label>
            <Textarea
              id="reject-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button
              onClick={confirmReject}
              disabled={review.isPending}
              className="bg-destructive text-destructive-foreground"
            >
              Reject application
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
