"use client";
import { useEffect, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import type { ActorProfile } from "@humanitarian-platform/shared";
import { api } from "./api";
import dynamic from "next/dynamic";
const Wallet = dynamic(() => import("./wallet"), { ssr: false });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = url && key ? createClient(url, key) : null;
export default function Account() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false),
    [notice, setNotice] = useState("");
  const [profile, setProfile] = useState<ActorProfile | null>(null);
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
    api<ActorProfile>("me", session.access_token, undefined, abort.signal)
      .then(setProfile)
      .catch(() => {
        if (!abort.signal.aborted) {
          setProfile(null);
          setNotice(
            "No se pudo consultar el perfil. Puedes volver a intentar la sincronización.",
          );
        }
      });
    return () => abort.abort();
  }, [session, revision]);
  async function login() {
    const result = await supabase!.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: location.origin + "/cuenta" },
    });
    if (result.error) setNotice(result.error.message);
  }
  async function logout() {
    const result = await supabase!.auth.signOut({ scope: "local" });
    setNotice(result.error?.message || "Sesión cerrada.");
    setProfile(null);
  }
  return (
    <Container maxWidth="sm">
      <Stack spacing={2} sx={{ py: 5 }}>
        <Typography variant="h4" component="h1">
          Mi cuenta
        </Typography>
        {!supabase ? (
          <p>Falta configurar el acceso de Supabase.</p>
        ) : !ready ? (
          <p>Consultando sesión…</p>
        ) : !session ? (
          <Button variant="contained" onClick={login}>
            Entrar con Google
          </Button>
        ) : (
          <>
            <Typography>{session.user.email}</Typography>
            <Button href="/cuenta/donativos">Historial de donativos</Button>
            {profile?.id === session.user.id && (
              <Box>
                <p>Perfil activo · {profile.id}</p>
                <p>Instituciones activas: {profile.memberships.length}</p>
              </Box>
            )}
            <Button
              onClick={() => {
                setNotice("");
                refresh((x) => x + 1);
              }}
            >
              Actualizar perfil
            </Button>
            <Button onClick={logout}>Cerrar sesión</Button>
          </>
        )}
        {process.env.NEXT_PUBLIC_CAVOS_APP_ID ? (
          <Wallet
            session={session}
            getToken={async () => {
              const current = (await supabase!.auth.getSession()).data.session;
              if (!current || current.user.id !== session?.user.id)
                throw new Error("La sesión ha cambiado");
              return current.access_token;
            }}
          />
        ) : (
          session && <p>Falta configurar Cavos Testnet.</p>
        )}
        <Typography role="status">{notice}</Typography>
      </Stack>
    </Container>
  );
}
