import posthog from "posthog-js";

/**
 * Client-side PostHog initialization (Next.js `instrumentation-client.ts`).
 * Runs before React hydration. If `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` is not
 * set (e.g. local/testnet without analytics), PostHog is never started and the
 * rest of the app behaves as before — no events, no errors.
 */
const projectToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;

if (projectToken) {
  try {
    posthog.init(projectToken, {
      api_host: apiHost ?? "https://us.i.posthog.com",
      // Autocapture of pages + clicks gives the raw material for funnels;
      // conversion events are sent explicitly by the integration layer.
      autocapture: true,
    });
  } catch (error) {
    // Never let analytics break the app (Jidoka: log, don't swallow silently).
    console.warn("[posthog] init failed", error);
  }
}

export function onRouterTransitionStart(url: string) {
  if (projectToken) {
    try {
      posthog.capture("$pageview", { url });
    } catch {
      /* ignore transient capture errors */
    }
  }
}
