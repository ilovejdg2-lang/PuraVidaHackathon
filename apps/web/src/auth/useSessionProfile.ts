"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { ActorProfile } from "@humanitarian-platform/shared";
import { api } from "../../app/cuenta/api";
import { supabaseBrowser as supabase } from "./supabaseBrowser";

export function useSessionProfile() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);
  const [profile, setProfile] = useState<ActorProfile | null>(null);
  const [notice, setNotice] = useState("");
  const [revision, refresh] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    let listening = true;
    let receivedEvent = false;
    const subscription = supabase.auth.onAuthStateChange((_event, next) => {
      receivedEvent = true;
      setSession(next);
      setReady(true);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!listening || receivedEvent) return;
      setSession(data.session);
      setReady(true);
      if (error) setNotice(error.message);
    });
    return () => {
      listening = false;
      subscription.data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    const abort = new AbortController();
    void (async () => {
      try {
        const fresh = supabase
          ? await supabase.auth.getSession()
          : { data: { session } };
        const token =
          fresh.data.session?.user.id === session.user.id
            ? (fresh.data.session?.access_token ?? session.access_token)
            : session.access_token;
        const next = await api<ActorProfile>(
          "me",
          token,
          undefined,
          abort.signal,
        );
        if (abort.signal.aborted) return;
        if (next.id !== session.user.id) {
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
  }, [session, revision]);

  return {
    supabase,
    session,
    ready,
    profile: session ? profile : null,
    notice,
    setNotice,
    refresh: () => refresh((value) => value + 1),
    token: session?.access_token ?? null,
  };
}
