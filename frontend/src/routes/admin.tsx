import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ClipboardCheck, Bell } from "lucide-react";
import { DashShell, type NavItem } from "@/components/site/dash-shell";
import { RoleGuard } from "@/components/site/auth-guard";

/** SRS 2.3.5: the administrator reviews store applications and reads own notifications only (FR-165). */
const nav: NavItem[] = [
  { to: "/admin", label: "Store applications", icon: ClipboardCheck },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
];

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Stylinger — Administrator" }] }),
  component: () => (
    <RoleGuard role="admin">
      <DashShell nav={nav} brandLabel="Administrator">
        <Outlet />
      </DashShell>
    </RoleGuard>
  ),
});
