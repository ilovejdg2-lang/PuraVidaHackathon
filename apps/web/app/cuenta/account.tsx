"use client";
import { useEffect, useState } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import {
  Alert,
  Box,
  Button,
  createTheme,
  Divider,
  IconButton,
  Stack,
  TextField,
  ThemeProvider,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  isContactComplete,
  type ActorProfile,
} from "@humanitarian-platform/shared";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ContactProfileForm } from "../../src/auth/organisms/ContactProfileForm";
import { CORA_LOADING, CoraLoading } from "../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../src/platform/organisms/SiteHeader";
import { grayscaleTheme } from "../../src/theme/grayscaleTheme";
import { AuthScreen } from "./AuthScreen";
import { GeoPrefsForm } from "./GeoPrefsForm";
import { api } from "./api";
import dynamic from "next/dynamic";
const Wallet = dynamic(() => import("./wallet"), { ssr: false });
const walletPanelTheme = createTheme(grayscaleTheme, {
  palette: {
    background: { default: "#191919", paper: "#303030" },
    text: { primary: "#F9F8F3", secondary: "#CEC9BB" },
  },
});
const motionSx = {
  transition: "background-color 240ms ease, color 240ms ease, border-color 240ms ease",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
} as const;
const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 0,
    bgcolor: "background.paper",
    "& fieldset": { borderRadius: 0, borderColor: "divider" },
    "&:hover fieldset": { borderColor: "text.primary" },
    "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1 },
  },
} as const;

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

export default function Account({ googleAuthReady }: { googleAuthReady: boolean }) {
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
  const [signInError, setSignInError] = useState("");
  const [mounted, setMounted] = useState(false);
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
    // Defer setState to avoid react-hooks/set-state-in-effect cascade renders.
    queueMicrotask(() => setMounted(true));
  }, []);

  useEffect(() => {
    if (!ready || !session || !next) return;
    router.replace(next);
  }, [ready, session, next, router]);

  async function login() {
    if (!googleAuthReady) {
      const message =
        "El acceso con Google todavía no está configurado. Faltan AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET.";
      setSignInError(message);
      setNotice(message);
      return;
    }
    const redirectTo =
      location.origin +
      "/cuenta" +
      (next ? `?next=${encodeURIComponent(next)}` : "");
    setSignInError("");
    try {
      await signIn("google", { redirectTo });
    } catch (error) {
      setSignInError(
        error instanceof Error ? error.message : "No se pudo continuar con Google.",
      );
    }
  }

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

  if (!mounted || !ready) {
    return (
      <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", px: 2, py: 6 }}>
        <CoraLoading message={CORA_LOADING.account} size="page" />
      </Box>
    );
  }

  if (!session) {
    return (
      <Box
        component="main"
        sx={{
          minHeight: "100vh",
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 475px) minmax(0, 1fr)" },
          overflowX: "hidden",
        }}
      >
        <Box
          sx={{
            bgcolor: "primary.main",
            color: "primary.contrastText",
            minHeight: { xs: 360, md: "100vh" },
            px: { xs: 3, md: "58px" },
            py: { xs: 4, md: 6 },
            display: "flex",
            flexDirection: "column",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Box component="img" src="/brand/hummingbird-black.svg" alt="" sx={{ width: 42, height: 42 }} />
            <Typography sx={{ fontFamily: "var(--font-anton), Impact, sans-serif", fontSize: 28, letterSpacing: 0.4 }}>
              CORA
            </Typography>
          </Stack>
          <Typography
            component="h1"
            sx={{
              mt: { xs: 5, md: 10 },
              fontFamily: "var(--font-anton), Impact, sans-serif",
              fontSize: { xs: 48, sm: 64, md: 72 },
              lineHeight: 0.92,
              maxWidth: 420,
            }}
          >
            UN PEQUEÑO GESTO. UN GRAN CAMBIO.
          </Typography>
          <Box
            component="img"
            src="/brand/hummingbird-black.svg"
            alt=""
            sx={{
              width: { xs: 120, md: 180 },
              mt: "auto",
              pt: 4,
              alignSelf: "flex-start",
            }}
          />
          <Typography sx={{ mt: 3, fontSize: 13, letterSpacing: 0.6 }}>
            CORA  ·  SOLIDARIDAD EN COSTA RICA
          </Typography>
        </Box>
        <AuthScreen googleAuthReady={googleAuthReady} signInError={signInError} />
      </Box>
    );
  }

  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Button component={Link} href="/" sx={{ ...motionSx, px: 0, color: "text.primary", textTransform: "none" }}>
          ←  Volver al sitio público
        </Button>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          sx={{ mt: 3, justifyContent: "space-between", alignItems: { md: "flex-end" } }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h1" sx={{ fontSize: { xs: 48, md: 64 } }}>MI CUENTA</Typography>
            <Typography sx={{ mt: 1, overflowWrap: "anywhere" }}>{session.user.email}</Typography>
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap sx={{ width: { xs: "100%", md: "auto" } }}>
            <Button variant="outlined" href="/cuenta/donativos" sx={{ ...motionSx, minHeight: 49 }}>
              Historial
            </Button>
            <Button
              variant="outlined"
              onClick={() => {
                setNotice("");
                refresh((x) => x + 1);
              }}
              sx={{ ...motionSx, minHeight: 49 }}
            >
              Actualizar perfil
            </Button>
            <Button variant="contained" color="primary" onClick={logout} sx={{ ...motionSx, minHeight: 49 }}>
              Cerrar sesión
            </Button>
          </Stack>
        </Stack>
        {notice && (
          <Alert severity={needsReauth ? "warning" : "info"} role="status" sx={{ mt: 3 }}>
            {notice}
          </Alert>
        )}
        {profileLoading && (
          <Typography role="status" sx={{ mt: 2 }}>Sincronizando perfil…</Typography>
        )}
        {needsReauth && (
          <Button variant="contained" color="primary" onClick={login} sx={{ mt: 2, minHeight: 49 }}>
            Volver a autenticarse
          </Button>
        )}
        {activeProfile && !activeProfile.memberships.some(
          (membership) => membership.role === "operator" && membership.capabilities.includes("manageCampaign"),
        ) && (
          <Box sx={{ mt: 4, bgcolor: "background.default", p: { xs: 2, md: 3 } }}>
            <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>ORGANIZACIÓN</Typography>
            <Typography sx={{ mt: 1, maxWidth: 640 }}>
              Para probar campañas y donaciones en Stellar Testnet. No implica verificación real de la organización.
              Tu sesión de Cavos y tu billetera no cambian.
            </Typography>
            <TextField
              label="Nombre de la organización"
              value={demoOrganizationName}
              onChange={(event) => setDemoOrganizationName(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 120 } }}
              required
              fullWidth
              sx={{ ...fieldSx, mt: 2, maxWidth: 480 }}
            />
            <Button
              variant="contained"
              color="primary"
              onClick={() => void createDemoOrganization()}
              disabled={creatingDemoOrganization || demoOrganizationName.trim().length < 2}
              sx={{ ...motionSx, mt: 2, minHeight: 49 }}
            >
              {creatingDemoOrganization ? "Creando…" : "Crear organización de prueba"}
            </Button>
          </Box>
        )}
        {activeProfile?.memberships.some(
          (membership) => membership.role === "operator" && membership.capabilities.includes("manageCampaign"),
        ) && (
          <Button component={Link} href="/organizacion/campanas/nueva" variant="outlined" sx={{ ...motionSx, mt: 3, minHeight: 49 }}>
            Crear campaña
          </Button>
        )}
        <Box
          sx={{
            mt: 4,
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1.2fr) minmax(0, 0.8fr)" },
            gap: { xs: 2, lg: 3 },
            alignItems: "start",
          }}
        >
          {activeProfile && (
            <Box component="section" sx={{ border: 1, borderColor: "divider", p: { xs: 2, md: 3 }, minWidth: 0 }}>
              <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>PERFIL ACTIVO</Typography>
              <Stack component="dl" spacing={0.5} sx={{ m: 0, mt: 2 }}>
                <Typography component="dt" variant="subtitle2">Identificador de tu perfil</Typography>
                <Typography component="dd" sx={{ m: 0, overflowWrap: "anywhere" }}>{activeProfile.id}</Typography>
              </Stack>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", my: 2 }}>
                <Typography>Instituciones activas: {activeProfile.memberships.length}</Typography>
                <Tooltip
                  title={
                    <Stack spacing={0.75}>
                      <span>Son las organizaciones verificadas en las que sos miembro activo.</span>
                      <span><strong>Lector.</strong> Podés consultar información de tu organización.</span>
                      <span>
                        <strong>Operador.</strong> Podés hacer tareas en su nombre, como gestionar campañas si tu organización tiene ese permiso.
                      </span>
                      <span>Podés donar a título personal aunque no pertenezcás a ninguna.</span>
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
            </Box>
          )}
          <ThemeProvider theme={walletPanelTheme}>
            <Box sx={{ bgcolor: "background.default", color: "text.primary", p: { xs: 2, md: 3 }, minWidth: 0 }}>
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
            </Box>
          </ThemeProvider>
        </Box>
        {activeProfile && (
          <Box component="section" sx={{ mt: 3, bgcolor: "background.default", p: { xs: 2, md: 3 } }}>
            <GeoPrefsForm
              token={token!}
              profile={activeProfile}
              onSaved={(saved) => {
                setProfile(saved);
                setNotice("Avisos por zona guardados.");
              }}
            />
          </Box>
        )}
      </Box>
    </Box>
  );
}
