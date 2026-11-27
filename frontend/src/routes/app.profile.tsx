import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/site/profile-page";

export const Route = createFileRoute("/app/profile")({
  head: () => ({ meta: [{ title: "Profile — Stylinger" }] }),
  component: ProfilePage,
});
