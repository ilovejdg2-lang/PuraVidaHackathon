"use client";

import { useEffect, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import type { ActorProfile } from "@humanitarian-platform/shared";
import { api } from "../../app/cuenta/api";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;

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
    void api<ActorProfile>("me", session.access_token, undefined, abort.signal)
      .then((next) => {
        if (!abort.signal.aborted) setProfile(next);
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          setProfile(null);
          setNotice("No se pudo consultar el perfil.");
        }
      });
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
