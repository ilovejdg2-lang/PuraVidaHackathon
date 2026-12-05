"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CavosProvider } from "@cavos/kit/react";
import type { Session } from "@supabase/supabase-js";
import { cavosBrowserConfig } from "./cavosConfig";
import { supabaseBrowser } from "./supabaseBrowser";

/**
 * Single app-wide CavosProvider.
 *
 * Cavos vault only accepts hosted Google/Apple ID tokens, or a JWT whose
 * issuer is registered as `identity.external` in the Cavos dashboard.
 * This project's policy currently has google/apple audiences and no
 * `external` issuer, so a Supabase access token cannot open the vault
 * (`kit/vault: sign in to open this wallet`).
 *
 * Default: Cavos login modal (wallet session) stays independent from the
 * Supabase Google session (app/profile). Set
 * NEXT_PUBLIC_CAVOS_USE_SUPABASE_JWT=true only after registering the
 * Supabase issuer in the Cavos dashboard.
 */
export function CavosSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const useSupabaseJwt =
    process.env.NEXT_PUBLIC_CAVOS_USE_SUPABASE_JWT === "true";

  useEffect(() => {
    if (!supabaseBrowser || !cavosBrowserConfig.appId || !useSupabaseJwt) {
      return;
    }
    let alive = true;
    const sub = supabaseBrowser.auth.onAuthStateChange((_event, next) => {
      if (alive) setSession(next);
    });
    void supabaseBrowser.auth.getSession().then(({ data }) => {
      if (alive) setSession(data.session);
    });
    return () => {
      alive = false;
      sub.data.subscription.unsubscribe();
    };
  }, [useSupabaseJwt]);

  if (!cavosBrowserConfig.appId) return children;

  if (useSupabaseJwt) {
    return (
      <CavosProvider
        config={cavosBrowserConfig}
        modal={{ appName: "Pura Vida", theme: "light" }}
        identity={
          session
            ? { userId: session.user.id, email: session.user.email }
            : null
        }
        identityToken={async () => {
          if (!supabaseBrowser) throw new Error("Supabase no configurado");
          const { data, error } = await supabaseBrowser.auth.getSession();
          if (error) throw error;
          const next = data.session;
          if (!next) throw new Error("Sesión de aplicación vencida");
          return next.access_token;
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
