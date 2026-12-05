"use client";

import { Suspense, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  escrowOperatorNextStep,
  type CampaignDetail,
} from "@humanitarian-platform/shared";
import { SiteHeader } from "../../../src/components/SiteHeader";
import { useSessionProfile } from "../../../src/auth/useSessionProfile";
import {
  CampaignApiError,
  listMyCampaigns,
  transitionCampaign,
  updateCampaignEscrow,
} from "../../../src/campaigns/api";
import { escrowLabel, statusLabel } from "../../../src/campaigns/labels";

type LoadState =
  | { status: "idle" }
  | { status: "loading"; token: string }
  | { status: "error"; token: string; message: string }
  | { status: "ok"; token: string; items: CampaignDetail[] };

function OrgCampaignsPage() {
  const { supabase, session, ready, profile, token, notice } =
    useSessionProfile();
  const search = useSearchParams();
  const createdId = search.get("created");
  const [state, setState] = useState<LoadState>({ status: "idle" });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!token) return;
    const abort = new AbortController();
    void listMyCampaigns(token, abort.signal)
      .then((items) => {
        if (!abort.signal.aborted) {
          setState({ status: "ok", token, items });
        }
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setState({
          status: "error",
          token,
          message:
            cause instanceof CampaignApiError
              ? cause.message
              : "No se pudieron cargar tus campañas.",
        });
      });
    return () => abort.abort();
  }, [token]);

  async function reload() {
    if (!token) return;
    try {
      const items = await listMyCampaigns(token);
      setState({ status: "ok", token, items });
      setActionError("");
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "No se pudo actualizar",
      );
    }
  }

  async function changeStatus(id: string, status: string, reason: string) {
    if (!token) return;
    setBusyId(id);
    try {
      await transitionCampaign(token, id, { status, reason });
      await reload();
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "No se pudo actualizar",
      );
    } finally {
      setBusyId(null);
    }
  }

  const loading =
    Boolean(token) &&
    (state.status === "idle" ||
      state.status === "loading" ||
      ((state.status === "ok" || state.status === "error") &&
        state.token !== token));
  const error =
    state.status === "error" && state.token === token ? state.message : "";
  const items =
    state.status === "ok" && state.token === token ? state.items : [];

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Box>
              <Typography variant="h4" component="h1" gutterBottom>
                Mis campañas
              </Typography>
              <Typography color="text.secondary">
                Solo ves y administrás las campañas de tus instituciones.
              </Typography>
            </Box>
            <Button
              component={Link}
              href="/organizacion/campanas/nueva"
              variant="contained"
              sx={{ minHeight: 44 }}
            >
              Crear campaña
            </Button>
          </Box>

          {createdId && (
            <Alert severity="success">
              Campaña creada. Está en borrador: publicá el estado y prepará el
              escrow antes de recibir donaciones. Luego aparecerá en el mapa si
              tiene coordenadas.
              <Button
                component={Link}
                href={`/escrow?campaignId=${createdId}`}
                size="small"
                sx={{ ml: 1 }}
              >
                Preparar escrow
              </Button>
            </Alert>
          )}

          {!supabase && (
            <Alert severity="warning">Falta configurar Supabase.</Alert>
          )}
          {ready && !session && (
            <Alert
              severity="info"
              action={
                <Button component={Link} href="/cuenta" color="inherit">
                  Ir a Mi cuenta
                </Button>
              }
            >
              Iniciá sesión para administrar campañas.
            </Alert>
          )}
          {notice && <Alert severity="info">{notice}</Alert>}
          {loading && <Typography role="status">Cargando…</Typography>}
          {(error || actionError) && (
            <Alert severity="error">{error || actionError}</Alert>
          )}
          {session && profile && items.length === 0 && !loading && !error && (
            <Alert severity="info">Todavía no tenés campañas.</Alert>
          )}

          {items.map((campaign) => (
            <Paper key={campaign.id} variant="outlined" sx={{ p: 2.5 }}>
              <Stack spacing={1.5}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 1,
                    flexWrap: "wrap",
                  }}
                >
                  <Typography variant="h6">{campaign.name}</Typography>
                  <Stack direction="row" spacing={1}>
                    <Chip size="small" label={statusLabel(campaign.status)} />
                    <Chip
                      size="small"
                      variant="outlined"
                      label={escrowLabel(campaign.escrowStatus)}
                    />
                  </Stack>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  {campaign.organizationName} · {campaign.location}
                </Typography>
                <Typography variant="body2">
                  Recaudado confirmado: {campaign.raisedConfirmed} /{" "}
                  {campaign.goalAmount} USDC
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  useFlexGap
                  sx={{ flexWrap: "wrap" }}
                >
                  <Button
                    component={Link}
                    href={`/campanas/${campaign.id}`}
                    size="small"
                  >
                    Ver pública
                  </Button>
                  <Button
                    component={Link}
                    href={`/organizacion/campanas/${campaign.id}/editar`}
                    size="small"
                  >
                    Editar
                  </Button>
                  <Button
                    component={Link}
                    href={`/organizacion/campanas/${campaign.id}/transparencia`}
                    size="small"
                  >
                    Trazabilidad
                  </Button>
                  <Button
                    component={Link}
                    href={`/transparencia?campaignId=${campaign.id}`}
                    size="small"
                  >
                    Vista pública
                  </Button>
                  {campaign.status === "draft" && (
                    <Button
                      size="small"
                      disabled={busyId === campaign.id}
                      onClick={() =>
                        void changeStatus(
                          campaign.id,
                          "active",
                          "Publicación desde el panel",
                        )
                      }
                    >
                      Publicar
                    </Button>
                  )}
                  {campaign.status === "active" && (
                    <Button
                      size="small"
                      disabled={busyId === campaign.id}
                      onClick={() =>
                        void changeStatus(
                          campaign.id,
                          "paused",
                          "Pausa temporal",
                        )
                      }
                    >
                      Pausar
                    </Button>
                  )}
                  {campaign.status === "paused" && (
                    <Button
                      size="small"
                      disabled={busyId === campaign.id}
                      onClick={() =>
                        void changeStatus(
                          campaign.id,
                          "active",
                          "Reactivación",
                        )
                      }
                    >
                      Reanudar
                    </Button>
                  )}
                  {(campaign.status === "active" ||
                    campaign.status === "paused") && (
                    <Button
                      size="small"
                      disabled={busyId === campaign.id}
                      onClick={() =>
                        void changeStatus(
                          campaign.id,
                          "closed",
                          "Cierre operativo",
                        )
                      }
                    >
                      Cerrar
                    </Button>
                  )}
                  {token && campaign.escrowStatus !== "ready" && (
                    <Button
                      size="small"
                      component={Link}
                      href={`/escrow?campaignId=${campaign.id}&title=${encodeURIComponent(campaign.name)}&goal=${encodeURIComponent(campaign.goalAmount)}`}
                      onClick={() => {
                        if (campaign.escrowStatus === "failed") {
                          void updateCampaignEscrow(token, campaign.id, {
                            escrowStatus: "preparing",
                          }).catch(() => undefined);
                        }
                      }}
                    >
                      {campaign.escrowStatus === "failed"
                        ? "Reintentar escrow"
                        : "Preparar escrow"}
                    </Button>
                  )}
                  {token &&
                    campaign.escrowContractId &&
                    campaign.escrowStatus !== "ready" && (
                      <Button
                        size="small"
                        disabled={busyId === campaign.id}
                        onClick={() => {
                          setBusyId(campaign.id);
                          void updateCampaignEscrow(token, campaign.id, {
                            escrowStatus: "ready",
                            escrowContractId: campaign.escrowContractId,
                            authorizeDonationTarget: true,
                          })
                            .then(reload)
                            .catch((cause) =>
                              setActionError(
                                cause instanceof Error
                                  ? cause.message
                                  : "No se pudo marcar el escrow",
                              ),
                            )
                            .finally(() => setBusyId(null));
                        }}
                      >
                        Marcar listo y autorizar donaciones
                      </Button>
                    )}
                  {token &&
                    campaign.escrowStatus === "ready" &&
                    !campaign.acceptsDonations && (
                      <Button
                        size="small"
                        disabled={busyId === campaign.id}
                        onClick={() => {
                          setBusyId(campaign.id);
                          void updateCampaignEscrow(token, campaign.id, {
                            escrowStatus: "ready",
                            escrowContractId: campaign.escrowContractId,
                            authorizeDonationTarget: true,
                          })
                            .then(reload)
                            .catch((cause) =>
                              setActionError(
                                cause instanceof Error
                                  ? cause.message
                                  : "No se pudo autorizar el destino",
                              ),
                            )
                            .finally(() => setBusyId(null));
                        }}
                      >
                        Autorizar destino de donación
                      </Button>
                    )}
                </Stack>
                {escrowOperatorNextStep(campaign.escrowStatus) && (
                  <Typography variant="body2" color="text.secondary">
                    {escrowOperatorNextStep(campaign.escrowStatus)}
                  </Typography>
                )}
                {campaign.donationBlockReason &&
                  campaign.escrowStatus === "ready" &&
                  !campaign.acceptsDonations && (
                    <Alert severity="warning">
                      {campaign.donationBlockReason}
                    </Alert>
                  )}
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Container>
    </Box>
  );
}

export default function OrgCampaignsPageSuspense() {
  return (
    <Suspense
      fallback={
        <main style={{ padding: 32 }}>Cargando campañas de organización…</main>
      }
    >
      <OrgCampaignsPage />
    </Suspense>
  );
}
