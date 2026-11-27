/**
 * Stylinger Analytics
 *
 * A thin, provider-agnostic event tracking layer.
 * To connect PostHog, Mixpanel, or GA4 later:
 *   1. Implement `sendToProvider()` below.
 *   2. No other files need to change.
 */

export type AnalyticsEvent =
  | "landing_page_view"
  | "cta_clicked"
  | "signup_started"
  | "signup_completed"
  | "email_verified"
  | "login"
  | "logout"
  | "role_selected"
  | "customer_waitlist_joined"
  | "merchant_waitlist_joined"
  | "forgot_password_requested"
  | "password_reset_completed";

export type EventProperties = Record<string, string | number | boolean | null | undefined>;

/**
 * Replace the body of this function to wire an analytics provider.
 *
 * Example (PostHog):
 *   posthog.capture(event, properties);
 *
 * Example (GA4):
 *   gtag('event', event, properties);
 */
function sendToProvider(event: AnalyticsEvent, properties?: EventProperties): void {
  // console.log(`[Analytics] ${event}`, properties ?? {});

  // ── Future: PostHog ───────────────────────────────────────────────────
  // if (typeof window !== "undefined" && window.posthog) {
  //   window.posthog.capture(event, properties);
  // }

  // ── Future: Google Analytics 4 ────────────────────────────────────────
  // if (typeof window !== "undefined" && window.gtag) {
  //   window.gtag("event", event, properties);
  // }

  void event;
  void properties;
}

/**
 * Track a named analytics event with optional properties.
 *
 * Usage:
 *   track("cta_clicked", { location: "hero" });
 */
export function track(event: AnalyticsEvent, properties?: EventProperties): void {
  try {
    sendToProvider(event, properties);
  } catch {
    // Never let analytics errors affect the user experience.
  }
}
