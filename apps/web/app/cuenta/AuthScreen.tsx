"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 0,
    bgcolor: "background.paper",
    "& fieldset": { borderRadius: 0, borderColor: "divider" },
    "&:hover fieldset": { borderColor: "text.primary" },
    "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1 },
  },
} as const;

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

function PasswordField({
  label,
  value,
  onChange,
  shown,
  onToggle,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  shown: boolean;
  onToggle: () => void;
}) {
  return (
    <TextField
      label={label}
      type={shown ? "text" : "password"}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      fullWidth
      autoComplete="off"
      sx={fieldSx}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={shown ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
                onClick={onToggle}
                edge="end"
                sx={{ borderRadius: 0 }}
              >
                <Typography component="span" sx={{ fontSize: 13, fontWeight: 600 }}>
                  {shown ? "Ocultar" : "Ver"}
                </Typography>
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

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
