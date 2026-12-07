"use client";

import { Suspense, useEffect, useState } from "react";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  escrowOperatorNextStep,
  type CampaignDetail,
} from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading, CoraLoadingFallback } from "../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../src/platform/organisms/SiteHeader";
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
  const { session, ready, profile, token, notice } =
    useSessionProfile();
  const pathname = usePathname();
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

  const denied = /403|permiso|autoriz|forbidden/i.test(error);
  const loginHref = "/cuenta?next=" + encodeURIComponent(pathname + (search.toString() ? "?" + search.toString() : ""));

  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Stack spacing={3}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              gap: 2,
              flexWrap: "wrap",
              alignItems: "flex-end",
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h1" sx={{ fontSize: { xs: 40, sm: 52, md: 64 } }}>
                MIS CAMPAÑAS
              </Typography>
              <Typography sx={{ mt: 1, color: "text.secondary" }}>
                Solo ves y administrás las campañas de tus instituciones.
              </Typography>
            </Box>
            <Button
              component={Link}
              href="/organizacion/campanas/nueva"
              variant="contained"
              color="primary"
              sx={{ minHeight: 49, alignSelf: "flex-end", width: { xs: "100%", sm: "auto" } }}
            >
              Crear campaña →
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

          {!ready && <CoraLoading message={CORA_LOADING.info} />}
          {ready && !session && (
            <Alert
              severity="info"
              action={
                <Button component={Link} href={loginHref} color="inherit">
                  Ir a Mi cuenta
                </Button>
              }
            >
              Iniciá sesión para administrar campañas.
            </Alert>
          )}
          {denied && (
            <Box sx={{ border: 1, borderColor: "divider", p: { xs: 2, md: 4 } }}>
              <Typography variant="h3" component="p" sx={{ fontSize: 28 }}>
                SIN ACCESO
              </Typography>
              <Typography sx={{ mt: 1 }}>{error}</Typography>
            </Box>
          )}
          {notice && <Alert severity="info">{notice}</Alert>}
          {loading && <CoraLoading message={CORA_LOADING.campaigns} />}
          {((error && !denied) || actionError) && (
            <Alert severity="error">{error || actionError}</Alert>
          )}
          {session && profile && items.length === 0 && !loading && !error && (
            <Box sx={{ border: 1, borderColor: "divider", p: { xs: 2, md: 4 } }}>
              <Typography variant="h3" component="p" sx={{ fontSize: 28 }}>
                SIN CAMPAÑAS
              </Typography>
              <Typography sx={{ mt: 1 }}>Todavía no tenés campañas.</Typography>
            </Box>
          )}

          {items.length > 0 && (
            <Box sx={{ display: { xs: "none", md: "grid" }, gridTemplateColumns: "minmax(0, 1.5fr) 0.6fr 0.8fr minmax(0, 1.4fr)", gap: 2, bgcolor: "text.primary", color: "background.paper", px: 2, py: 1.5 }}>
              <Typography sx={{ fontWeight: 600, fontSize: 14 }}>Campaña</Typography>
              <Typography sx={{ fontWeight: 600, fontSize: 14 }}>Estado</Typography>
              <Typography sx={{ fontWeight: 600, fontSize: 14 }}>Custodia</Typography>
              <Typography sx={{ fontWeight: 600, fontSize: 14 }}>Administración</Typography>
            </Box>
          )}
          {items.map((campaign) => (
            <Box
              key={campaign.id}
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.5fr) 0.6fr 0.8fr minmax(0, 1.4fr)" },
                gap: { xs: 1, md: 2 },
                alignItems: "start",
                bgcolor: "background.default",
                border: 1,
                borderColor: "divider",
                px: 2,
                py: 2,
                minWidth: 0,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontFamily: "var(--font-anton), Impact, sans-serif", fontSize: 22, overflowWrap: "anywhere" }}>
                  {campaign.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {campaign.organizationName} · {campaign.location}
                </Typography>
                <Typography variant="body2">
                  Recaudado confirmado: {campaign.raisedConfirmed} / {campaign.goalAmount} USDC
                </Typography>
              </Box>
              <Typography sx={{ fontWeight: 600, color: "secondary.main" }}>{statusLabel(campaign.status)}</Typography>
              <Typography color="text.secondary">{escrowLabel(campaign.escrowStatus)}</Typography>
              <Stack spacing={1.5} sx={{ minWidth: 0 }}>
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
                    Editar →
                  </Button>
                  <Button
                    component={Link}
                    href={`/organizacion/campanas/${campaign.id}/materiales`}
                    size="small"
                  >
                    Materiales
                  </Button>
                  <Button
                    component={Link}
                    href={`/organizacion/campanas/${campaign.id}/custodia`}
                    size="small"
                  >
                    Custodia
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
            </Box>
          ))}
        </Stack>
      </Box>
    </Box>
  );
}

export default function OrgCampaignsPageSuspense() {
  return (
    <Suspense
      fallback={
        <CoraLoadingFallback message={CORA_LOADING.campaigns} />
      }
    >
      <OrgCampaignsPage />
    </Suspense>
  );
}
