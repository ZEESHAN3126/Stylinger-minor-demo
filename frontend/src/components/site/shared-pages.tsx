import { PageHeader, GlassCard, EmptyState } from "@/components/site/dash-shell";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useOrders,
} from "@/lib/queries";
import { NOTIFICATION_TYPE_LABEL, ORDER_STATUS_LABEL, formatINR, type ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Loading / error rows used by every data page (NFR-003, NFR-036). */
export function LoadState({ isLoading, error }: { isLoading: boolean; error: unknown }) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-3 py-10 text-sm text-muted-foreground" role="status">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald border-t-transparent" />{" "}
        Loading…
      </div>
    );
  }
  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        {(error as ApiError).message ?? "Something went wrong. Please try again."}
      </div>
    );
  }
  return null;
}

export function errorToast(e: unknown) {
  toast.error((e as ApiError)?.message ?? "Something went wrong. Please try again.");
}

/** FR-077..083: own notifications only, labelled by type, mark as read. */
export function NotificationsPage() {
  const { data = [], isLoading, error } = useNotifications();
  const markOne = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const unread = data.filter((n) => !n.is_read).length;

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Messages about your account, store, stock and orders."
        action={
          unread > 0 ? (
            <Button
              variant="ghost"
              className="rounded-full border border-hairline"
              onClick={() => markAll.mutate(undefined, { onError: errorToast })}
            >
              Mark all as read
            </Button>
          ) : undefined
        }
      />
      <LoadState isLoading={isLoading} error={error} />
      {!isLoading && !error && data.length === 0 && (
        <EmptyState title="No notifications" description="You're all caught up." />
      )}
      <ul className="space-y-3">
        {data.map((n) => (
          <li key={n.id}>
            <GlassCard
              className={cn("flex items-start gap-4 p-5", !n.is_read && "ring-1 ring-emerald/40")}
            >
              <span className="shrink-0 rounded-full border border-hairline px-2.5 py-0.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                {NOTIFICATION_TYPE_LABEL[n.type]}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{n.title}</div>
                <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                <div className="mt-2 text-[11px] text-muted-foreground">
                  {new Date(n.created_at).toLocaleString("en-IN")}
                </div>
              </div>
              {!n.is_read && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="shrink-0 rounded-full"
                  onClick={() => markOne.mutate(n.id, { onError: errorToast })}
                >
                  Mark read
                </Button>
              )}
            </GlassCard>
          </li>
        ))}
      </ul>
    </>
  );
}

/** FR-070..076 (customer) and FR-132..138 (merchant): read-only, scoped by RLS. */
export function OrdersPage({ audience }: { audience: "customer" | "merchant" }) {
  const { data = [], isLoading, error } = useOrders();
  return (
    <>
      <PageHeader
        eyebrow="Orders"
        title={audience === "customer" ? "My orders" : "Store orders"}
        description="Orders are read-only. They come from the order data source; Stylinger does not take payments."
      />
      <LoadState isLoading={isLoading} error={error} />
      {!isLoading && !error && data.length === 0 && (
        <EmptyState
          title="No orders found"
          description="Orders will appear here when they are recorded."
        />
      )}
      <div className="space-y-4">
        {data.map((o) => (
          <GlassCard key={o.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                  Order
                </div>
                <div className="font-medium">{o.invoice_number || "Not available"}</div>
              </div>
              <div className="text-sm text-muted-foreground">
                {new Date(o.created_at).toLocaleDateString("en-IN")}
              </div>
              <span className="rounded-full bg-emerald/15 px-3 py-1 text-xs text-emerald">
                {ORDER_STATUS_LABEL[o.srs_status]}
              </span>
              <div className="font-display text-xl">{formatINR(o.grand_total)}</div>
            </div>
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-[11px] uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="py-1 font-normal">Product</th>
                  <th className="py-1 font-normal">SKU</th>
                  <th className="py-1 font-normal">Size</th>
                  <th className="py-1 text-right font-normal">Unit price</th>
                  <th className="py-1 text-right font-normal">Qty</th>
                </tr>
              </thead>
              <tbody>
                {o.order_items.map((l) => (
                  <tr key={l.id} className="border-t border-hairline">
                    <td className="py-2">{l.product_name ?? "Not available"}</td>
                    <td className="py-2">{l.sku ?? "Not available"}</td>
                    <td className="py-2">{l.size ?? "Not available"}</td>
                    <td className="py-2 text-right">{formatINR(l.unit_price)}</td>
                    <td className="py-2 text-right">{l.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        ))}
      </div>
    </>
  );
}
