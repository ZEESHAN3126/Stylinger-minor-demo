import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGuard } from "@/components/site/auth-guard";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Welcome to Stylinger" }] }),
  component: OnboardingLayout,
});

function OnboardingLayout() {
  return (
    <AuthGuard>
      <Outlet />
    </AuthGuard>
  );
}
