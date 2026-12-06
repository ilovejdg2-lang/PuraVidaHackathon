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
import type {
  CampaignDetail,
  MaterialPointPublic,
} from "@humanitarian-platform/shared";
import { SiteHeader } from "../../../src/components/SiteHeader";
import { CampaignApiError, getCampaign } from "../../../src/campaigns/api";
import {
  beneficiaryUnitLabel,
  escrowLabel,
  statusLabel,
} from "../../../src/campaigns/labels";
import { listMaterialPoints } from "../../../src/materials/api";
import { needLifecycleLabel, unitLabel } from "../../../src/materials/labels";
import { analytics } from "../../../src/lib/analytics";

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
  const [points, setPoints] = useState<MaterialPointPublic[]>([]);

  useEffect(() => {
    if (!id) return;
    analytics.campaignDetailView({ campaignId: id });
  }, [id]);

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
    void listMaterialPoints(id, abort.signal)
      .then((rows) => {
        if (!abort.signal.aborted) setPoints(rows);
      })
      .catch(() => {
        if (!abort.signal.aborted) setPoints([]);
      });
    return () => abort.abort();
  }, [id]);

  const loading = !state || state.id !== id || state.status === "loading";
  const error =
    state && state.id === id && state.status === "error" ? state.message : "";
  const campaign =
    state && state.id === id && state.status === "ok" ? state.campaign : null;

  const donateHref = campaign
    ? "/campanas/" +
      encodeURIComponent(campaign.id) +
      "/donar" +
      (campaign.economicNeedId
        ? "?needId=" + encodeURIComponent(campaign.economicNeedId)
        : "")
    : "/escrow";

  const materialNeeds =
    campaign?.needs.filter((n) => n.kind === "material" && n.status === "active") ??
    [];
  const economicNeed = campaign?.needs.find(
    (n) => n.kind === "economic" && n.status === "active",
  );
  const acceptsMaterials =
    campaign?.status === "active" && materialNeeds.length > 0;
  const dropoffPoints = points.filter((p) => p.kind === "dropoff");
  const purchasePoints = points.filter((p) => p.kind === "purchase");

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
                  color={
                    campaign.escrowStatus === "failed"
                      ? "error"
                      : campaign.escrowStatus === "ready"
                        ? "success"
                        : "default"
                  }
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
                A · Donar dinero
              </Typography>
              {economicNeed && (
                <Typography sx={{ mb: 1 }} color="text.secondary">
                  {economicNeed.title}
                  {economicNeed.description
                    ? ` — ${economicNeed.description}`
                    : ""}
                </Typography>
              )}
              <Typography sx={{ whiteSpace: "pre-wrap", mb: 2 }}>
                {campaign.fundPurpose}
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
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {campaign.progress.percentLabel}
                {campaign.progress.overfunded
                  ? " · Hay sobrefinanciación; la barra se muestra al 100%."
                  : ""}
                {campaign.progress.goalReached
                  ? " · Meta alcanzada. Eso no libera fondos automáticamente."
                  : ""}
              </Typography>
              <Button
                component={Link}
                href={donateHref}
                variant="contained"
                disabled={!campaign.acceptsDonations}
                onClick={() => analytics.campaignCtaAportar({ campaignId: id })}
                sx={{ minHeight: 44 }}
              >
                Donar dinero
              </Button>
              {!campaign.acceptsDonations && campaign.donationBlockReason && (
                <Alert
                  severity={
                    campaign.escrowStatus === "failed" ? "warning" : "info"
                  }
                  sx={{ mt: 2 }}
                  action={
                    campaign.escrowStatus === "failed" ||
                    campaign.escrowStatus === "preparing" ||
                    campaign.escrowStatus === "none" ? (
                      <Button
                        component={Link}
                        href="/organizacion/campanas"
                        color="inherit"
                        size="small"
                      >
                        Ir a Mis campañas
                      </Button>
                    ) : undefined
                  }
                >
                  {campaign.donationBlockReason}
                </Alert>
              )}
            </Paper>

            {(dropoffPoints.length > 0 || purchasePoints.length > 0) && (
              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Dónde comprar y dónde entregar
                </Typography>
                <Alert severity="info" sx={{ mb: 2 }}>
                  Comprar en los puntos sugeridos es opcional. Una tienda no
                  recibe donaciones salvo que también figure como punto de
                  entrega. Datos ilustrativos de Testnet; sin precios en vivo.
                </Alert>
                {purchasePoints.length > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Typography sx={{ fontWeight: 600, mb: 1 }}>
                      Dónde comprar (opcional)
                    </Typography>
                    <Stack spacing={1.5}>
                      {purchasePoints.map((point) => (
                        <Box key={point.id}>
                          <Typography>{point.name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {point.address}
                          </Typography>
                          {point.instructions && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ whiteSpace: "pre-wrap" }}
                            >
                              {point.instructions}
                            </Typography>
                          )}
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                )}
                {dropoffPoints.length > 0 && (
                  <Box>
                    <Typography sx={{ fontWeight: 600, mb: 1 }}>
                      Dónde entregar
                    </Typography>
                    <Stack spacing={1.5}>
                      {dropoffPoints.map((point) => (
                        <Box key={point.id}>
                          <Typography>{point.name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {point.address}
                          </Typography>
                          {point.instructions && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ whiteSpace: "pre-wrap" }}
                            >
                              {point.instructions}
                            </Typography>
                          )}
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                )}
              </Paper>
            )}

            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                B · Aportar materiales
              </Typography>
              {materialNeeds.length === 0 ? (
                <Typography color="text.secondary">
                  Esta campaña no publica necesidades materiales activas.
                </Typography>
              ) : (
                <Stack spacing={2}>
                  <Alert severity="info">
                    Un compromiso reserva la cantidad. Solo cuenta como recibido
                    cuando la organización lo confirma en el punto de entrega.
                  </Alert>
                  {materialNeeds.map((need) => {
                    const remaining =
                      need.coverage?.remainingForNew ??
                      need.quantityRequested ??
                      "0";
                    const unit = unitLabel(need.unit);
                    return (
                      <Box
                        key={need.id}
                        sx={{
                          borderTop: 1,
                          borderColor: "divider",
                          pt: 2,
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            mb: 0.25,
                            flexWrap: "wrap",
                          }}
                        >
                          <Typography sx={{ fontWeight: 600 }}>
                            {need.itemLabel ?? need.title}
                          </Typography>
                          {(() => {
                            const label = needLifecycleLabel(need.lifecycleStatus);
                            return label ? (
                              <Chip
                                size="small"
                                color="primary"
                                variant="outlined"
                                label={label}
                              />
                            ) : null;
                          })()}
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                          {need.presentation
                            ? `${need.presentation} · `
                            : ""}
                          Solicitado: {need.quantityRequested} {unit}
                          {need.coverage
                            ? ` · Comprometido: ${need.coverage.committed} · Recibido: ${need.coverage.received} · Distribuido: ${need.coverage.distributed}`
                            : ""}
                        </Typography>
                        <Typography sx={{ mt: 0.5 }}>
                          Cuánto falta para nuevos compromisos: {remaining}{" "}
                          {unit}
                        </Typography>
                        {need.instructions && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 0.5, whiteSpace: "pre-wrap" }}
                          >
                            {need.instructions}
                          </Typography>
                        )}
                      </Box>
                    );
                  })}
                  <Button
                    component={Link}
                    href={
                      "/campanas/" +
                      encodeURIComponent(campaign.id) +
                      "/aportar"
                    }
                    variant="contained"
                    color="secondary"
                    disabled={!acceptsMaterials}
                    sx={{ minHeight: 44, alignSelf: "flex-start" }}
                  >
                    Aportar materiales
                  </Button>
                  {!acceptsMaterials && campaign.status !== "active" && (
                    <Alert severity="info">
                      La campaña no está activa; no admite nuevos compromisos
                      materiales.
                    </Alert>
                  )}
                </Stack>
              )}
            </Paper>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Button
                component={Link}
                href={`/transparencia?campaignId=${campaign.id}`}
                variant="outlined"
                sx={{ minHeight: 44 }}
              >
                Ver transparencia
              </Button>
              <Button
                component={Link}
                href={`/organizacion/campanas/${campaign.id}/materiales`}
                variant="text"
                sx={{ minHeight: 44 }}
              >
                Recepción (organización)
              </Button>
            </Stack>
          </Stack>
        )}
      </Container>
    </Box>
  );
}
