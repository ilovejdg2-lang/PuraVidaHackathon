"use client";

import { type ReactNode } from "react";
import { CavosProvider } from "@cavos/kit/react";
import { useSession } from "next-auth/react";
import { cavosBrowserConfig } from "./cavosConfig";

/**
 * Single app-wide CavosProvider.
 *
 * Cavos vault only accepts hosted Google/Apple ID tokens, or a JWT whose
 * issuer is registered as `identity.external` in the Cavos dashboard.
 * This project's policy currently has google/apple audiences and no
 * `external` issuer, so an Auth.js app token (GitHub or Google OAuth for
 * the app) cannot open the vault (`kit/vault: sign in to open this wallet`).
 *
 * Signing in to the app with Google ≠ Cavos Google/Apple vault login:
 * audiences and issuers differ. Default: Cavos modal stays independent.
 * Set NEXT_PUBLIC_CAVOS_USE_AUTHJS_JWT=true only after registering the
 * Auth.js JWT issuer in the Cavos dashboard.
 */
export function CavosSessionProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const useAuthJsJwt =
    process.env.NEXT_PUBLIC_CAVOS_USE_AUTHJS_JWT === "true";

  if (!cavosBrowserConfig.appId) return children;

  if (useAuthJsJwt) {
    return (
      <CavosProvider
        config={cavosBrowserConfig}
        modal={{ appName: "Pura Vida", theme: "light" }}
        identity={
          session
            ? { userId: session.user.id ?? "", email: session.user.email ?? undefined }
            : null
        }
        identityToken={async () => {
          if (!session?.authToken)
            throw new Error("Sesión de aplicación vencida");
          return session.authToken;
        }}
      >
        {children}
      </CavosProvider>
    );
  }

  return (
    <CavosProvider
      config={cavosBrowserConfig}
      modal={{ appName: "Pura Vida", theme: "light" }}
    >
      {children}
    </CavosProvider>
  );
}
