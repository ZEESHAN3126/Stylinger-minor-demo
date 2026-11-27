import { createFileRoute, Outlet } from "@tanstack/react-router";
import { DashShell, type NavItem } from "@/components/site/dash-shell";
import { RoleGuard } from "@/components/site/auth-guard";
import {
  LayoutDashboard,
  Boxes,
  PlusSquare,
  QrCode,
  FileText,
  ShoppingBag,
  Bell,
  Store,
} from "lucide-react";

const nav: NavItem[] = [
  { to: "/merchant", label: "Dashboard", icon: LayoutDashboard },
  { to: "/merchant/inventory", label: "Inventory", icon: Boxes },
  { to: "/merchant/products/new", label: "Add Product", icon: PlusSquare },
  { to: "/merchant/qr", label: "QR Codes", icon: QrCode },
  { to: "/merchant/reports", label: "Reports", icon: FileText },
  { to: "/merchant/orders", label: "Orders", icon: ShoppingBag },
  { to: "/merchant/notifications", label: "Notifications", icon: Bell },
  { to: "/merchant/settings", label: "Store Settings", icon: Store },
];

export const Route = createFileRoute("/merchant")({
  head: () => ({ meta: [{ title: "Stylinger — Merchant" }] }),
  component: () => (
    <RoleGuard role="merchant">
      <DashShell nav={nav} brandLabel="Merchant">
        <Outlet />
      </DashShell>
    </RoleGuard>
  ),
});
