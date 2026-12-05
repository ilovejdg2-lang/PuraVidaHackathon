"use client";

import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { SiteHeader } from "../src/components/SiteHeader";
import { useSessionProfile } from "../src/auth/useSessionProfile";

export default function Home() {
  const { supabase, session, ready, profile, token } = useSessionProfile();
  const canManage =
    profile?.memberships.some((membership) =>
      membership.capabilities.includes("manageCampaign"),
    ) ?? false;
  const walletReady = Boolean(profile?.wallets?.some((wallet) => wallet.network === "testnet"));

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Typography variant="h4" gutterBottom color="text.primary">
              Humanitarian Platform
            </Typography>
            {!supabase ? (
              <Alert severity="warning">Falta configurar Supabase.</Alert>
            ) : !ready ? (
              <Typography role="status">Restaurando sesión…</Typography>
            ) : !session ? (
              <Stack spacing={2}>
                <Typography color="text.secondary">
                  Primero iniciá sesión para crear una emergencia o donar a una
                  existente en el mapa.
                </Typography>
                <Button
                  component={Link}
                  href="/cuenta?next=/"
                  variant="contained"
                  sx={{ alignSelf: "flex-start", minHeight: 44 }}
                >
                  Iniciar sesión
                </Button>
              </Stack>
            ) : (
              <Stack spacing={2}>
                <Typography color="text.secondary">
                  Sesión activa{session.user.email ? `: ${session.user.email}` : ""}.
                  Elegí un camino. Tener sesión no implica que la billetera ya
                  esté lista para firmar.
                </Typography>
                {!walletReady && (
                  <Alert severity="info">
                    Todavía no hay una billetera Testnet vinculada. Podés
                    explorar y crear borradores, pero para donar vinculá la
                    billetera en Mi cuenta.
                  </Alert>
                )}
                <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                  <Button
                    component={Link}
                    href={
                      canManage
                        ? "/organizacion/campanas/nueva"
                        : "/organizacion/campanas"
                    }
                    variant="contained"
                    color="primary"
                    sx={{ minHeight: 44 }}
                  >
                    Crear emergencia que necesita donaciones
                  </Button>
                  <Button
                    component={Link}
                    href="/mapa"
                    variant="outlined"
                    color="primary"
                    sx={{ minHeight: 44 }}
                  >
                    Donar a una emergencia en el mapa
                  </Button>
                  <Button
                    component={Link}
                    href="/cuenta"
                    variant="outlined"
                    color="primary"
                    sx={{ minHeight: 44 }}
                  >
                    Mi cuenta y billetera
                  </Button>
                </Box>
                {!canManage && (
                  <Alert severity="info">
                    Crear y publicar emergencias requiere una organización
                    verificada con permiso de gestión. Si solo vas a donar, usá
                    el mapa.
                  </Alert>
                )}
                {token && canManage && (
                  <Button
                    component={Link}
                    href="/organizacion/campanas"
                    sx={{ alignSelf: "flex-start" }}
                  >
                    Administrar mis campañas
                  </Button>
                )}
              </Stack>
            )}
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}
