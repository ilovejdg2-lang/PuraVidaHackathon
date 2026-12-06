"use client";
import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  isContactComplete,
  type ActorProfile,
} from "@humanitarian-platform/shared";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ContactProfileForm } from "../../src/auth/ContactProfileForm";
import { SignInButtons } from "../../src/auth/SignInButtons";
import { safeAuthRedirect } from "../../src/auth/providers";
import { GeoPrefsForm } from "./GeoPrefsForm";
import { api } from "./api";
import dynamic from "next/dynamic";
const Wallet = dynamic(() => import("./wallet"), { ssr: false });
const accountPanelSx = { p: { xs: 2, sm: 3 }, minWidth: 0 };

function safeNext(value: string | null) {
  return safeAuthRedirect(value);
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
      user: "Tu sesión venció o no es válida. Volvé a iniciar sesión.",
      reauth: true,
    };
  }
  if (/503|unavailable|Falta AUTH_SECRET/i.test(message)) {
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
  const { data: session, status } = useSession();
  const ready = status !== "loading";
  const token = session?.authToken ?? null;
  const userId = session?.user?.id ?? null;
  const [notice, setNotice] = useState("");
  const [needsReauth, setNeedsReauth] = useState(false);
  const [profile, setProfile] = useState<ActorProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [demoOrganizationName, setDemoOrganizationName] = useState("");
  const [creatingDemoOrganization, setCreatingDemoOrganization] = useState(false);
  const [revision, refresh] = useState(0);
  const activeProfile =
    session && profile?.id === userId ? profile : null;

  useEffect(() => {
    if (!token || !userId) {
      // Diferir el setState: evita setState síncrono dentro del efecto.
      queueMicrotask(() => setProfile(null));
      return;
    }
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
        const nextProfile = await api<ActorProfile>(
          "me",
          token,
          undefined,
          abort.signal,
        );
        if (abort.signal.aborted) return;
        if (nextProfile.id !== userId) {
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
  }, [token, userId, revision]);

  useEffect(() => {
    if (!ready || !session || !next) return;
    router.replace(next);
  }, [ready, session, next, router]);

  async function logout() {
    try {
      sessionStorage.clear();
    } catch {
      /* ignore */
    }
    await signOut({ callbackUrl: "/cuenta" });
  }

  async function createDemoOrganization() {
    if (!token || !session || creatingDemoOrganization) return;
    setCreatingDemoOrganization(true);
    setNotice("");
    try {
      const organization = await api<{ id: string; name: string }>(
        "me/demo-organization", token, { name: demoOrganizationName.trim() },
      );
      const nextProfile = await api<ActorProfile>("me", token);
      setProfile(nextProfile);
      setNotice(`Organización de prueba lista: ${organization.name}. Ya podés crear una campaña.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "No se pudo crear la organización de prueba.");
    } finally {
      setCreatingDemoOrganization(false);
    }
  }

  return (
    <Container component="main" maxWidth={session ? "lg" : "sm"}>
      <Stack spacing={3} sx={{ py: { xs: 3, md: 5 } }}>
        <Stack
          component="header"
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          sx={{
            alignItems: { md: "center" },
            justifyContent: "space-between",
          }}
        >
          <Stack spacing={0.5} sx={{ minWidth: 0 }}>
            <Button
              component={Link}
              href="/"
              size="small"
              startIcon={<span aria-hidden="true">←</span>}
              sx={{ alignSelf: "flex-start", px: 0, textTransform: "none" }}
            >
              Volver al sitio público
            </Button>
            <Typography variant="h4" component="h1">
              Mi cuenta
            </Typography>
            {session && (
              <Typography
                color="text.secondary"
                sx={{ overflowWrap: "anywhere" }}
              >
                {session.user.email}
              </Typography>
            )}
          </Stack>
          {session && (
            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{ flexWrap: "wrap" }}
            >
              <Button variant="outlined" href="/cuenta/donativos">
                Historial de donativos
              </Button>
              <Button
                onClick={() => {
                  setNotice("");
                  refresh((x) => x + 1);
                }}
              >
                Actualizar perfil
              </Button>
              <Button onClick={logout}>Cerrar sesión</Button>
            </Stack>
          )}
        </Stack>
        {notice && (
          <Alert severity={needsReauth ? "warning" : "info"} role="status">
            {notice}
          </Alert>
        )}
        {!ready ? (
          <p>Consultando sesión…</p>
        ) : !session ? (
          <SignInButtons
            redirectPath={
              "/cuenta" + (next ? `?next=${encodeURIComponent(next)}` : "")
            }
            fullWidth
          />
        ) : (
          <>
            {profileLoading && (
              <Typography role="status">Sincronizando perfil…</Typography>
            )}
            {needsReauth && (
              <Stack spacing={1} sx={{ alignSelf: "flex-start" }}>
                <Typography variant="body2" color="text.secondary">
                  Volvé a autenticarte con el mismo proveedor que usaste antes
                  (Google y GitHub no comparten perfil).
                </Typography>
                <SignInButtons
                  redirectPath={
                    "/cuenta" +
                    (next ? `?next=${encodeURIComponent(next)}` : "")
                  }
                />
              </Stack>
            )}
            {activeProfile && !activeProfile.memberships.some(
              (membership) => membership.role === "operator" && membership.capabilities.includes("manageCampaign"),
            ) && (
              <Paper component="section" variant="outlined" sx={accountPanelSx}>
                <Stack spacing={2}>
                  <Typography variant="h6" component="h2">Crear mi organización de prueba</Typography>
                  <Typography color="text.secondary">
                    Para probar campañas y donaciones en Stellar Testnet. No implica verificación real de la organización.
                    Tu sesión de Cavos y tu billetera no cambian.
                  </Typography>
                  <TextField label="Nombre de la organización" value={demoOrganizationName}
                    onChange={(event) => setDemoOrganizationName(event.target.value)}
                    slotProps={{ htmlInput: { maxLength: 120 } }} required />
                  <Button variant="contained" onClick={() => void createDemoOrganization()}
                    disabled={creatingDemoOrganization || demoOrganizationName.trim().length < 2}
                    sx={{ alignSelf: "flex-start" }}>
                    {creatingDemoOrganization ? "Creando…" : "Crear organización de prueba"}
                  </Button>
                </Stack>
              </Paper>
            )}
            {activeProfile?.memberships.some(
              (membership) => membership.role === "operator" && membership.capabilities.includes("manageCampaign"),
            ) && (
              <Button component={Link} href="/organizacion/campanas/nueva" variant="outlined"
                sx={{ alignSelf: "flex-start" }}>Crear campaña</Button>
            )}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  md: "repeat(2, minmax(0, 1fr))",
                },
                alignItems: "start",
                gap: { xs: 2, md: 3 },
              }}
            >
              {activeProfile && (
                <Paper component="section" variant="outlined" sx={accountPanelSx}>
                  <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
                    Perfil activo
                  </Typography>
                  <Stack component="dl" spacing={0.5} sx={{ m: 0 }}>
                    <Typography component="dt" variant="subtitle2">
                      Identificador de tu perfil
                    </Typography>
                    <Typography component="dd" sx={{ m: 0, overflowWrap: "anywhere" }}>
                      {activeProfile.id}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ alignItems: "center", my: 2 }}
                  >
                    <Typography>
                      Instituciones activas: {activeProfile.memberships.length}
                    </Typography>
                    <Tooltip
                      title={
                        <Stack spacing={0.75}>
                          <span>
                            Son las organizaciones verificadas en las que sos miembro activo.
                          </span>
                          <span>
                            <strong>Lector.</strong> Podés consultar información de tu organización.
                          </span>
                          <span>
                            <strong>Operador.</strong> Podés hacer tareas en su nombre, como
                            gestionar campañas si tu organización tiene ese permiso.
                          </span>
                          <span>
                            Podés donar a título personal aunque no pertenezcás a ninguna.
                          </span>
                        </Stack>
                      }
                      describeChild
                      arrow
                      enterTouchDelay={0}
                      leaveTouchDelay={12000}
                    >
                      <IconButton size="small" aria-label="Qué significa instituciones activas">
                        <span aria-hidden="true">ⓘ</span>
                      </IconButton>
                    </Tooltip>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    Contacto:{" "}
                    {isContactComplete(activeProfile)
                      ? `${activeProfile.countryCode} · ${activeProfile.addressCity}`
                      : "incompleto (se pedirá al donar)"}
                  </Typography>
                  <Divider sx={{ my: 3 }} />
                  <ContactProfileForm
                    token={token!}
                    profile={activeProfile}
                    onSaved={(saved) => {
                      setProfile(saved);
                      setNotice("Contacto guardado.");
                    }}
                  />
                </Paper>
              )}
              <Stack spacing={{ xs: 2, md: 3 }} sx={{ minWidth: 0 }}>
                <Paper variant="outlined" sx={accountPanelSx}>
                  {process.env.NEXT_PUBLIC_CAVOS_APP_ID ? (
                    <Wallet
                      session={session}
                      getToken={async () => {
                        if (!token) throw new Error("La sesión ha cambiado");
                        return token;
                      }}
                    />
                  ) : (
                    <Typography>Falta configurar Cavos Testnet.</Typography>
                  )}
                </Paper>
                {activeProfile && (
                  <Paper component="section" variant="outlined" sx={accountPanelSx}>
                    <GeoPrefsForm
                      token={token!}
                      profile={activeProfile}
                      onSaved={(saved) => {
                        setProfile(saved);
                        setNotice("Avisos por zona guardados.");
                      }}
                    />
                  </Paper>
                )}
              </Stack>
            </Box>
          </>
        )}
      </Stack>
    </Container>
  );
}
