import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/components/site/shared-pages";

export const Route = createFileRoute("/merchant/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Stylinger" }] }),
  component: NotificationsPage,
});
