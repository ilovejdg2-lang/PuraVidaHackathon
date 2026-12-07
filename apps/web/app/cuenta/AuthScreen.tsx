"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import {
  Alert,
  Box,
  Button,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { GoogleMark } from "../../src/auth/atoms/GoogleMark";
import { PasswordField, authFieldSx } from "../../src/auth/molecules/PasswordField";

const fieldSx = authFieldSx;

export function AuthScreen({
  googleAuthReady,
  signInError,
}: {
  googleAuthReady: boolean;
  signInError: string;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const [googleError, setGoogleError] = useState("");

  function submitCredentials() {
    // Formulario de correo/contraseña aún no disponible; aviso limpio, sin
    // exponer detalles de implementación al usuario.
    setNotice("El acceso por correo o contraseña estará disponible próximamente.");
  }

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
          {mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
        </Typography>
        {mode === "register" && (
          <TextField label="Nombre completo" fullWidth autoComplete="off" sx={fieldSx} />
        )}
        <TextField
          label="Correo"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          fullWidth
          autoComplete="email"
          sx={fieldSx}
        />
        <PasswordField
          label="Contraseña"
          value={password}
          onChange={setPassword}
          shown={showPassword}
          onToggle={() => setShowPassword((current) => !current)}
        />
        {mode === "register" && (
          <PasswordField
            label="Confirmar contraseña"
            value={confirm}
            onChange={setConfirm}
            shown={showConfirm}
            onToggle={() => setShowConfirm((current) => !current)}
          />
        )}
        {mode === "login" && (
          <Button
            onClick={() => setNotice("La recuperación de contraseña estará disponible próximamente.")}
            sx={{ px: 0, alignSelf: "flex-start", minHeight: 44, textTransform: "none" }}
          >
            ¿Olvidaste tu contraseña?
          </Button>
        )}
        {notice && (
          <Alert severity="info" role="status" sx={{ maxWidth: 460 }}>
            {notice}
          </Alert>
        )}
        {(signInError || googleError) && (
          <Alert severity="error" sx={{ maxWidth: 460 }}>
            {googleError || signInError}
          </Alert>
        )}
        <Button variant="contained" color="primary" onClick={submitCredentials} sx={{ minHeight: 52 }}>
          {mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
        </Button>
      </Stack>
      <Divider sx={{ my: 4, maxWidth: 520, borderColor: "divider" }} />
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        O continuá con
      </Typography>
      <Button
        variant="outlined"
        disabled={!googleAuthReady}
        onClick={() => void continueWithGoogle()}
        startIcon={<GoogleMark />}
        sx={{ minHeight: 52, width: { xs: "100%", sm: "auto" }, maxWidth: 460 }}
      >
        Continuar con Google
      </Button>
      <Stack direction="row" spacing={1} sx={{ mt: 3 }}>
        {mode === "login" ? (
          <Button onClick={() => setMode("register")} sx={{ px: 0, textTransform: "none", minHeight: 44 }}>
            ¿No tenés cuenta? Crear cuenta
          </Button>
        ) : (
          <Button onClick={() => setMode("login")} sx={{ px: 0, textTransform: "none", minHeight: 44 }}>
            ¿Ya tenés cuenta? Iniciar sesión
          </Button>
        )}
      </Stack>
    </Box>
  );
}
