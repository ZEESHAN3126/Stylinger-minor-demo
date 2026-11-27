import { createFileRoute } from "@tanstack/react-router";
import { OrdersPage } from "@/components/site/shared-pages";

export const Route = createFileRoute("/app/orders")({
  head: () => ({ meta: [{ title: "My orders — Stylinger" }] }),
  component: () => <OrdersPage audience="customer" />,
});
