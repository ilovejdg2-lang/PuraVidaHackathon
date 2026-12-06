"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import type { ActorProfile } from "@humanitarian-platform/shared";
import { api } from "../../app/cuenta/api";

/**
 * Public contract preserved for consumers: returns `session`, `token`,
 * `ready`, `refresh`, `profile` (plus `notice`). Backed by Auth.js v5 instead
 * of Supabase auth; `token` is the signed Auth.js JWT used as `Bearer` for the
 * REST API.
 */
export function useSessionProfile() {
  const { data: session, status } = useSession();
  const ready = status !== "loading";
  const [profile, setProfile] = useState<ActorProfile | null>(null);
  const [notice, setNotice] = useState("");
  const [revision, refresh] = useState(0);

  const token = session?.authToken ?? null;
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!token || !userId) {
      // Diferir el setState: evita setState síncrono dentro del efecto.
      queueMicrotask(() => setProfile(null));
      return;
    }
    const abort = new AbortController();
    void (async () => {
      try {
        const next = await api<ActorProfile>(
          "me",
          token,
          undefined,
          abort.signal,
        );
        if (abort.signal.aborted) return;
        if (next.id !== userId) {
          throw new Error("Perfil distinto a la sesión");
        }
        setProfile(next);
        setNotice("");
      } catch (error) {
        if (abort.signal.aborted) return;
        console.warn("[perfil]", error);
        setProfile(null);
        setNotice(
          error instanceof Error
            ? `No se pudo consultar el perfil: ${error.message}`
            : "No se pudo consultar el perfil.",
        );
      }
    })();
    return () => abort.abort();
  }, [token, userId, revision]);

  return {
    session,
    ready,
    profile: session ? profile : null,
    notice,
    setNotice,
    refresh: () => refresh((value) => value + 1),
    token,
  };
}
