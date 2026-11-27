import { createFileRoute } from "@tanstack/react-router";
import { OrdersPage } from "@/components/site/shared-pages";

export const Route = createFileRoute("/merchant/orders")({
  head: () => ({ meta: [{ title: "Store orders — Stylinger" }] }),
  component: () => <OrdersPage audience="merchant" />,
});
