import { createFileRoute, Outlet } from "@tanstack/react-router";
import { DashShell, type NavItem } from "@/components/site/dash-shell";
import { RoleGuard } from "@/components/site/auth-guard";
import {
  Home,
  Shirt,
  Sparkles,
  ScanLine,
  MapPin,
  ShoppingBag,
  Bell,
  User,
  Search,
} from "lucide-react";

const nav: NavItem[] = [
  { to: "/app", label: "Home", icon: Home },
  { to: "/app/catalog", label: "Browse products", icon: Search },
  { to: "/app/wardrobe", label: "My Wardrobe", icon: Shirt },
  { to: "/app/suggestions", label: "Outfit Suggestions", icon: Sparkles },
  { to: "/app/scanner", label: "QR Scanner", icon: ScanLine },
  { to: "/app/stores", label: "Stores", icon: MapPin },
  { to: "/app/orders", label: "Orders", icon: ShoppingBag },
  { to: "/app/notifications", label: "Notifications", icon: Bell },
  { to: "/app/profile", label: "Profile", icon: User },
];

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: "Stylinger — Your wardrobe" }] }),
  component: () => (
    <RoleGuard role="customer">
      <DashShell nav={nav} brandLabel="Customer">
        <Outlet />
      </DashShell>
    </RoleGuard>
  ),
});
