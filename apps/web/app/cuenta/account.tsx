"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Alert,
  Box,
  Button,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import {
  isContactComplete,
  type ActorProfile,
} from "@humanitarian-platform/shared";
import { useRouter, useSearchParams } from "next/navigation";
import { ContactProfileForm } from "../../src/auth/ContactProfileForm";
import { GeoPrefsForm } from "./GeoPrefsForm";
import { supabaseBrowser as supabase } from "../../src/auth/supabaseBrowser";
import { api } from "./api";
import dynamic from "next/dynamic";
const Wallet = dynamic(() => import("./wallet"), { ssr: false });

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

function profileErrorMessage(error: unknown): {
  user: string;
  reauth: boolean;
} {
  const message = error instanceof Error ? error.message : "Error desconocido";
  const reauth =
    /401|unauthorized|sesión|session|jwt|expir/i.test(message) ||
    message === "La API respondió 401";
  if (reauth) {
    return {
      user: "Tu sesión venció o no es válida. Volvé a iniciar sesión con Google.",
      reauth: true,
    };
  }
  if (/503|unavailable|Falta Supabase/i.test(message)) {
    return {
      user: "El servicio de identidad no está disponible. Reintentá en unos segundos.",
      reauth: false,
    };
  }
  if (/Failed to fetch|NetworkError|fetch/i.test(message)) {
    return {
      user: "No hay conexión con la API (¿está corriendo en :3001?). Reintentá cuando vuelva.",
      reauth: false,
    };
  }
  return {
    user: `No se pudo consultar el perfil: ${message}`,
    reauth: false,
  };
}

export default function Account() {
  const router = useRouter();
  const search = useSearchParams();
  const next = safeNext(search.get("next"));
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [needsReauth, setNeedsReauth] = useState(false);
  const [profile, setProfile] = useState<ActorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [revision, refresh] = useState(0);
  const activeProfile =
    session && profile?.id === session.user.id ? profile : null;

  useEffect(() => {
    if (!supabase) return;
    let listening = true;
    let receivedEvent = false;
    const subscription = supabase.auth.onAuthStateChange((_event, nextSession) => {
      receivedEvent = true;
      setSession(nextSession);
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
    let settled = false;
    queueMicrotask(() => {
      if (!abort.signal.aborted) {
        setProfileLoading(true);
        setNeedsReauth(false);
      }
    });
    void (async () => {
      try {
        const fresh = await supabase!.auth.getSession();
        const token =
          fresh.data.session?.access_token &&
          fresh.data.session.user.id === session.user.id
            ? fresh.data.session.access_token
            : session.access_token;
        const nextProfile = await api<ActorProfile>(
          "me",
          token,
          undefined,
          abort.signal,
        );
        if (abort.signal.aborted) return;
        if (nextProfile.id !== session.user.id) {
          throw new Error("El perfil no coincide con la sesión activa");
        }
        setProfile(nextProfile);
        setNotice("");
      } catch (error) {
        if (abort.signal.aborted) return;
        console.warn("[perfil]", error);
        setProfile(null);
        const mapped = profileErrorMessage(error);
        setNotice(mapped.user);
        setNeedsReauth(mapped.reauth);
      } finally {
        settled = true;
        if (!abort.signal.aborted) setProfileLoading(false);
      }
    })();
    return () => {
      abort.abort();
      if (!settled) {
        /* fetch aborted; next effect owns loading state */
      }
    };
  }, [session, revision]);

  useEffect(() => {
    if (!ready || !session || !next) return;
    router.replace(next);
  }, [ready, session, next, router]);

  async function login() {
    const redirectTo =
      location.origin +
      "/cuenta" +
      (next ? `?next=${encodeURIComponent(next)}` : "");
    const result = await supabase!.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (result.error) setNotice(result.error.message);
  }

  async function logout() {
    const result = await supabase!.auth.signOut({ scope: "local" });
    setNotice(result.error?.message || "Sesión de aplicación cerrada.");
    setProfile(null);
    setSession(null);
    setNeedsReauth(false);
    setProfileLoading(false);
    try {
      sessionStorage.clear();
    } catch {
      /* ignore */
    }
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
            {profileLoading && <p>Sincronizando perfil…</p>}
            {activeProfile && (
              <Box>
                <p>Perfil activo · {activeProfile.id}</p>
                <p>Instituciones activas: {activeProfile.memberships.length}</p>
                <p>
                  Contacto:{" "}
                  {isContactComplete(activeProfile)
                    ? `${activeProfile.countryCode} · ${activeProfile.addressCity}`
                    : "incompleto (se pedirá al donar)"}
                </p>
                <ContactProfileForm
                  token={session.access_token}
                  profile={activeProfile}
                  onSaved={(saved) => {
                    setProfile(saved);
                    setNotice("Contacto guardado.");
                  }}
                />
                <GeoPrefsForm
                  token={session.access_token}
                  profile={activeProfile}
                  onSaved={(saved) => {
                    setProfile(saved);
                    setNotice("Avisos por zona guardados.");
                  }}
                />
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
            {needsReauth && (
              <Button variant="contained" onClick={login}>
                Volver a autenticarse
              </Button>
            )}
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
        {notice && (
          <Alert severity={needsReauth ? "warning" : "info"} role="status">
            {notice}
          </Alert>
        )}
      </Stack>
    </Container>
  );
}
