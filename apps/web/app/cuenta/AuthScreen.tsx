"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";

function GoogleMark() {
  return (
    <Box component="svg" viewBox="0 0 48 48" aria-hidden="true" sx={{ width: 18, height: 18, flexShrink: 0 }}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.3 4.2-4.2 5.6l6.3 5.3C37.4 38.4 44 34 44 24c0-1.3-.1-2.7-.4-3.5z" />
    </Box>
  );
}

/**
 * Pantalla de autenticación de cuenta.
 *
 * El único flujo soportado es OAuth con Google. No se ofrecen formularios de
 * correo/contraseña/registro/recuperación (que no existen en esta integración de
 * Auth.js) ni se exponen detalles internos de configuración al usuario final.
 */
export function AuthScreen({
  googleAuthReady,
  signInError,
}: {
  googleAuthReady: boolean;
  signInError: string;
}) {
  const [googleError, setGoogleError] = useState("");

  async function continueWithGoogle() {
    if (!googleAuthReady) return;
    setGoogleError("");
    try {
      await signIn("google", { redirectTo: window.location.href });
    } catch (error) {
      setGoogleError(
        error instanceof Error ? error.message : "No se pudo continuar con Google.",
      );
    }
  }

  return (
    <Box sx={{ bgcolor: "background.paper", px: { xs: 2, sm: 4, lg: "72px" }, py: { xs: 4, md: 8 }, minWidth: 0 }}>
      <Button component={Link} href="/" sx={{ px: 0, minHeight: 44, textTransform: "none", color: "text.primary" }}>
        ←  Volver al sitio público
      </Button>
      <Typography variant="h1" sx={{ mt: 4, fontSize: { xs: 48, md: 72 } }}>
        MI CUENTA
      </Typography>
      <Stack spacing={2} sx={{ mt: 3, maxWidth: 460 }}>
        <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 36 } }}>
          Iniciar sesión
        </Typography>
        <Typography color="text.secondary">
          Esta plataforma autentica con Google. No se usan correo ni contraseña.
        </Typography>
        {!googleAuthReady && (
          <Alert severity="info" sx={{ maxWidth: 460 }}>
            La autenticación por Google todavía no está disponible en este entorno.
          </Alert>
        )}
        {(signInError || googleError) && (
          <Alert severity="error" sx={{ maxWidth: 460 }}>
            {googleError || signInError}
          </Alert>
        )}
        <Button
          variant="outlined"
          disabled={!googleAuthReady}
          onClick={() => void continueWithGoogle()}
          startIcon={<GoogleMark />}
          sx={{ minHeight: 52, width: { xs: "100%", sm: "auto" }, maxWidth: 460 }}
        >
          Continuar con Google
        </Button>
      </Stack>
    </Box>
  );
}
