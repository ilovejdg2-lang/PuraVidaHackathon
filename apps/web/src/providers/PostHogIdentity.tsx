"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import posthog from "posthog-js";

/**
 * Links PostHog events to the authenticated user. Runs whenever the Auth.js
 * session changes:
 * - user logged in -> `posthog.identify(userId)` (stable id from auth)
 * - user logged out -> `posthog.reset()` so the next person doesn't inherit identity
 *
 * Inactive when PostHog was never initialized (no project token), matching the
 * guard in `instrumentation-client.ts`.
 */
const posthogEnabled = Boolean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN);

export function PostHogIdentity() {
  const { data: session, status } = useSession();
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!posthogEnabled || typeof window === "undefined") return;
    try {
      if (status === "authenticated" && userId) {
        posthog.identify(userId);
      } else if (status === "unauthenticated") {
        posthog.reset();
      }
    } catch (error) {
      console.warn("[posthog] identify failed", error);
    }
  }, [status, userId]);

  return null;
}
