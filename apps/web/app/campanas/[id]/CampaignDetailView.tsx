"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import type { CampaignDetail } from "@humanitarian-platform/shared";
import { SiteHeader } from "../../../src/components/SiteHeader";
import { CampaignApiError, getCampaign } from "../../../src/campaigns/api";
import {
  beneficiaryUnitLabel,
  escrowLabel,
  statusLabel,
} from "../../../src/campaigns/labels";

type LoadState =
  | { status: "loading"; id: string }
  | { status: "error"; id: string; message: string }
  | { status: "ok"; id: string; campaign: CampaignDetail };

export default function CampaignDetailView() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [state, setState] = useState<LoadState | null>(
    id ? { status: "loading", id } : null,
  );

  useEffect(() => {
    if (!id) return;
    const abort = new AbortController();
    void getCampaign(id, abort.signal)
      .then((campaign) => {
        if (!abort.signal.aborted) {
          setState({ status: "ok", id, campaign });
        }
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setState({
          status: "error",
          id,
          message:
            cause instanceof CampaignApiError && cause.status === 404
              ? "Esta campaña no existe o no está disponible públicamente."
              : cause instanceof Error
                ? cause.message
                : "No se pudo cargar la campaña.",
        });
      });
    return () => abort.abort();
  }, [id]);

  const loading = !state || state.id !== id || state.status === "loading";
  const error =
    state && state.id === id && state.status === "error" ? state.message : "";
  const campaign =
    state && state.id === id && state.status === "ok" ? state.campaign : null;

  const donateHref = campaign
    ? `/escrow?campaignId=${encodeURIComponent(campaign.id)}&title=${encodeURIComponent(campaign.name)}&goal=${encodeURIComponent(campaign.goalAmount)}&contractId=${encodeURIComponent(campaign.escrowContractId ?? "")}`
    : "/escrow";

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="md" sx={{ py: 4 }}>
        {loading && <Typography role="status">Cargando campaña…</Typography>}
        {error && (
          <Alert
            severity="warning"
            action={
              <Button component={Link} href="/campanas" color="inherit">
                Volver al listado
              </Button>
            }
          >
            {error}
          </Alert>
        )}
        {campaign && (
          <Stack spacing={3}>
            <Box>
              <Stack
                direction="row"
                spacing={1}
                sx={{ mb: 1, flexWrap: "wrap" }}
              >
                <Chip label={statusLabel(campaign.status)} />
                <Chip
                  variant="outlined"
                  label={escrowLabel(campaign.escrowStatus)}
                />
              </Stack>
              <Typography variant="h4" component="h1" gutterBottom>
                {campaign.name}
              </Typography>
              <Typography color="text.secondary">
                {campaign.organizationName} · {campaign.location}
              </Typography>
            </Box>

            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Emergencia
              </Typography>
              <Typography sx={{ whiteSpace: "pre-wrap" }}>
                {campaign.emergencyDescription}
              </Typography>
            </Paper>

            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Población beneficiaria
              </Typography>
              <Typography sx={{ whiteSpace: "pre-wrap", mb: 1 }}>
                {campaign.beneficiaryDescription}
              </Typography>
              {campaign.beneficiaryCount != null &&
                campaign.beneficiaryUnit && (
                  <Typography color="text.secondary">
                    Estimación: {campaign.beneficiaryCount}{" "}
                    {beneficiaryUnitLabel(campaign.beneficiaryUnit)}
                  </Typography>
                )}
            </Paper>

            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Destino de los fondos
              </Typography>
              <Typography sx={{ whiteSpace: "pre-wrap" }}>
                {campaign.fundPurpose}
              </Typography>
            </Paper>

            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Recaudación confirmada
              </Typography>
              <Typography sx={{ mb: 1 }}>
                {campaign.raisedConfirmed} / {campaign.goalAmount}{" "}
                {campaign.assetCode} · faltan {campaign.progress.remaining}{" "}
                {campaign.assetCode}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={campaign.progress.barPercent}
                sx={{ mb: 1 }}
                aria-label={`Progreso ${campaign.progress.percentLabel}`}
              />
              <Typography variant="body2" color="text.secondary">
                {campaign.progress.percentLabel}
                {campaign.progress.overfunded
                  ? " · Hay sobrefinanciación; la barra se muestra al 100%."
                  : ""}
                {campaign.progress.goalReached
                  ? " · Meta alcanzada. Eso no libera fondos automáticamente."
                  : ""}
              </Typography>
            </Paper>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Button
                component={Link}
                href={donateHref}
                variant="contained"
                disabled={!campaign.acceptsDonations}
                sx={{ minHeight: 44 }}
              >
                Donar a esta campaña
              </Button>
              <Button
                component={Link}
                href={`/transparencia?campaignId=${campaign.id}`}
                variant="outlined"
                sx={{ minHeight: 44 }}
              >
                Ver transparencia
              </Button>
            </Stack>
            {!campaign.acceptsDonations && campaign.donationBlockReason && (
              <Alert severity="info">{campaign.donationBlockReason}</Alert>
            )}
          </Stack>
        )}
      </Container>
    </Box>
  );
}
