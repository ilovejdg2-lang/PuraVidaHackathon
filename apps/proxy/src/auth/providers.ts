import type { Provider } from "next-auth/providers";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";

/**
 * Auth.js OAuth providers for the proxy layer. Moved from
 * `apps/web/src/auth/providers.ts` so the sign-in flow runs at the proxy
 * origin (same-origin session cookie).
 */

/** Auth.js provider ids we support for app login (not Cavos vault). */
export type AuthProviderId = "github" | "google";

export type AuthProviderOption = {
  id: AuthProviderId;
  name: string;
  label: string;
};

const LABELS: Record<AuthProviderId, string> = {
  github: "Entrar con GitHub",
  google: "Entrar con Google",
};

function envPair(id: string, secret: string | undefined): boolean {
  return Boolean(id?.trim() && secret?.trim());
}

/**
 * Build Auth.js providers only when both client id and secret exist.
 * Missing pairs stay omitted so the UI never offers a dead button.
 */
export function buildAuthProviders(): Provider[] {
  const providers: Provider[] = [];
  if (
    envPair(
      process.env.AUTH_GITHUB_ID ?? "",
      process.env.AUTH_GITHUB_SECRET,
    )
  ) {
    providers.push(
      GitHub({
        clientId: process.env.AUTH_GITHUB_ID!,
        clientSecret: process.env.AUTH_GITHUB_SECRET!,
      }),
    );
  }
  if (
    envPair(
      process.env.AUTH_GOOGLE_ID ?? "",
      process.env.AUTH_GOOGLE_SECRET,
    )
  ) {
    providers.push(
      Google({
        clientId: process.env.AUTH_GOOGLE_ID!,
        clientSecret: process.env.AUTH_GOOGLE_SECRET!,
        authorization: {
          params: {
            // OpenID + email/profile only — enough for Auth.js session.
            scope: "openid email profile",
          },
        },
      }),
    );
  }
  return providers;
}

/** Server-side list for tests and docs (no secrets). */
export function configuredAuthProviderOptions(): AuthProviderOption[] {
  const options: AuthProviderOption[] = [];
  if (
    envPair(
      process.env.AUTH_GITHUB_ID ?? "",
      process.env.AUTH_GITHUB_SECRET,
    )
  ) {
    options.push({ id: "github", name: "GitHub", label: LABELS.github });
  }
  if (
    envPair(
      process.env.AUTH_GOOGLE_ID ?? "",
      process.env.AUTH_GOOGLE_SECRET,
    )
  ) {
    options.push({ id: "google", name: "Google", label: LABELS.google });
  }
  return options;
}

export function authProviderLabel(id: string): string {
  if (id === "github" || id === "google") return LABELS[id];
  return `Entrar con ${id}`;
}

/**
 * Only allow same-origin relative paths as post-login destinations.
 * Blocks protocol-relative (`//evil`) and absolute external URLs.
 */
export function safeAuthRedirect(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || value.includes("@")) return null;
  try {
    const parsed = new URL(value, "http://local.invalid");
    if (parsed.origin !== "http://local.invalid") return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}
