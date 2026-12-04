"use client";

import {
  AppBar,
  Box,
  Button,
  Container,
  Paper,
  Toolbar,
  Typography,
} from "@mui/material";
import Link from "next/link";

export default function Home() {
  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="static" elevation={0} color="default">
        <Toolbar>
          <Typography variant="h6" color="text.primary">
            Humanitarian Platform
          </Typography>
        </Toolbar>
      </AppBar>
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom color="text.primary">
            Inicio
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            Coordinación de ayuda humanitaria y financiamiento transparente.
            Fase 1: aportes on-chain y billetera embebida. Fase 2: desembolsos
            (SDP) vía issues de equipo.
          </Typography>
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Button component={Link} href="/escrow" variant="contained" color="primary">
              Piloto de escrow (Testnet)
            </Button>
            <Button component={Link} href="/cuenta" variant="outlined" color="primary">
              Mi cuenta
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
