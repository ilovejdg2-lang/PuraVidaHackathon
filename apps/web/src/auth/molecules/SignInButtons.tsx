"use client";

import { useEffect, useState } from "react";
import { getProviders, signIn } from "next-auth/react";
import { Alert, Button, Stack, Typography } from "@mui/material";
import {
  authProviderLabel,
  safeAuthRedirect,
  type AuthProviderId,
} from "../providers";

type Props = {
  /** Relative path (e.g. `/cuenta?next=/mapa`) after Auth.js returns. */
  redirectPath?: string | null;
  /** Absolute same-origin URL when the caller already built one. */
  redirectTo?: string | null;
  size?: "small" | "medium" | "large";
  fullWidth?: boolean;
};

type ProviderState =
  | { status: "loading" }
  | { status: "ready"; ids: AuthProviderId[] }
  | { status: "error"; message: string };

function isAuthProviderId(id: string): id is AuthProviderId {
  return id === "github" || id === "google";
}

export function SignInButtons({
  redirectPath,
  redirectTo,
  size = "medium",
  fullWidth = false,
}: Props) {
  const [state, setState] = useState<ProviderState>({ status: "loading" });
  const [busy, setBusy] = useState<AuthProviderId | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const providers = await getProviders();
        if (cancelled) return;
        const ids = Object.keys(providers ?? {}).filter(isAuthProviderId);
        setState({ status: "ready", ids });
      } catch (err) {
        if (cancelled) return;
        setState({
          status: "error",
          message:
            err instanceof Error
              ? err.message
              : "No se pudieron cargar los proveedores de acceso.",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function login(provider: AuthProviderId) {
    if (busy) return;
    setBusy(provider);
    setError("");
    try {
      const safePath = safeAuthRedirect(redirectPath);
      const target =
        redirectTo?.startsWith(location.origin + "/")
          ? redirectTo
          : location.origin +
            (safePath ?? "/cuenta");
      await signIn(provider, { redirectTo: target });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo iniciar sesión. Reintentá.",
      );
      setBusy(null);
    }
  }

  if (state.status === "loading") {
    return (
      <Typography role="status" color="text.secondary">
        Cargando opciones de acceso…
      </Typography>
    );
  }

  if (state.status === "error") {
    return (
      <Alert severity="error" role="alert">
        {state.message}
      </Alert>
    );
  }

  if (state.ids.length === 0) {
    return (
      <Alert severity="warning" role="status">
        El acceso no está configurado en este entorno. Faltan las variables de
        OAuth del servidor (`AUTH_GOOGLE_*` y/o `AUTH_GITHUB_*`).
      </Alert>
    );
  }

  return (
    <Stack spacing={1.5} sx={{ width: fullWidth ? "100%" : "auto" }}>
      {error && (
        <Alert severity="error" role="alert">
          {error}
        </Alert>
      )}
      {state.ids.map((id) => (
        <Button
          key={id}
          variant="contained"
          size={size}
          fullWidth={fullWidth}
          disabled={busy !== null}
          onClick={() => void login(id)}
          aria-busy={busy === id}
        >
          {busy === id ? "Redirigiendo…" : authProviderLabel(id)}
        </Button>
      ))}
      <Typography variant="caption" color="text.secondary">
        Google y GitHub son identidades separadas: el mismo correo no fusiona
        perfiles, donaciones ni permisos.
      </Typography>
    </Stack>
  );
}
