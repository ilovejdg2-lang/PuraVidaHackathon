"use client";

import { Children, useEffect, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { Alert, Box, Button, Chip, Typography } from "@mui/material";
import Link from "next/link";
import type {
  CampaignDetail,
  MaterialPointPublic,
} from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../src/platform/organisms/SiteHeader";
import { CampaignApiError, getCampaign } from "../../../src/campaigns/api";
import {
  beneficiaryUnitLabel,
  escrowLabel,
  statusLabel,
} from "../../../src/campaigns/labels";
import { listMaterialPoints } from "../../../src/materials/api";
import { needLifecycleLabel, unitLabel } from "../../../src/materials/labels";
import { analytics } from "../../../src/lib/analytics";
import {
  getTransparency,
  listEvidences,
  listMovements,
  type Evidence,
  type Movement,
  type TransparencyOverview,
} from "../../../src/transparency/api";
import {
  movementStatusLabel,
  movementTypeLabel,
} from "../../../src/transparency/labels";

type LoadState =
  | { status: "loading"; id: string }
  | { status: "error"; id: string; message: string }
  | { status: "ok"; id: string; campaign: CampaignDetail };

type Panel = "detalles" | "actualizaciones" | "evidencias" | "transparencia";

const panels: { id: Panel; label: string }[] = [
  { id: "detalles", label: "Detalles" },
  { id: "actualizaciones", label: "Actualizaciones" },
  { id: "evidencias", label: "Evidencias" },
  { id: "transparencia", label: "Transparencia" },
];

const motionSx = {
  transition: "background-color 240ms ease, color 240ms ease, border-color 240ms ease",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
} as const;

const PHOTO_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Inundaciones_en_Costa_Rica,_octubre_de_2011.jpg";

export default function CampaignDetailView() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [state, setState] = useState<LoadState | null>(
    id ? { status: "loading", id } : null,
  );
  const [points, setPoints] = useState<MaterialPointPublic[]>([]);
  const [panel, setPanel] = useState<Panel>("detalles");
  const [movements, setMovements] = useState<Movement[] | null>(null);
  const [evidences, setEvidences] = useState<Evidence[] | null>(null);
  const [overview, setOverview] = useState<TransparencyOverview | null>(null);
  const [sideNote, setSideNote] = useState("");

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
    void Promise.all([
      listMovements(id, { page: 1, pageSize: 10, signal: abort.signal }),
      listEvidences(id, abort.signal),
      getTransparency(id, abort.signal),
    ])
      .then(([nextMovements, nextEvidences, nextOverview]) => {
        if (abort.signal.aborted) return;
        setMovements(nextMovements.items);
        setEvidences(nextEvidences);
        setOverview(nextOverview);
        setSideNote("");
      })
      .catch(() => {
        if (abort.signal.aborted) return;
        setMovements([]);
        setEvidences([]);
        setOverview(null);
        setSideNote("No se pudieron cargar actualizaciones, evidencias o transparencia.");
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
    campaign?.needs.filter((need) => need.kind === "material" && need.status === "active") ??
    [];
  const economicNeed = campaign?.needs.find(
    (need) => need.kind === "economic" && need.status === "active",
  );
  const acceptsMaterials = campaign?.status === "active" && materialNeeds.length > 0;
  const dropoffPoints = points.filter((point) => point.kind === "dropoff");
  const purchasePoints = points.filter((point) => point.kind === "purchase");
  const progress = campaign
    ? Math.max(0, Math.min(100, campaign.progress.barPercent))
    : 0;
  const place = campaign
    ? (campaign.subdivisionLabel || campaign.location || "Ubicación").toUpperCase()
    : "";

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.paper", color: "text.primary" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 4 } }}>
        <Box
          component={Link}
          href="/campanas"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            minHeight: 44,
            color: "text.primary",
            fontSize: 15,
            fontWeight: 600,
            textDecoration: "none",
            ...motionSx,
            "&:hover": { color: "secondary.main" },
            "&:focus-visible": {
              outline: "2px solid",
              outlineColor: "primary.main",
              outlineOffset: 3,
            },
          }}
        >
          ←&nbsp;&nbsp;Volver a campañas
        </Box>

        {loading && <CoraLoading message={CORA_LOADING.info} sx={{ mt: 3 }} />}
        {error && (
          <Alert
            severity="warning"
            sx={{ mt: 3 }}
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
          <Box sx={{ mt: { xs: 2, lg: 3 } }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 512px) minmax(0, 1fr)" },
                gap: { xs: 3, lg: 4 },
                alignItems: "start",
              }}
            >
              <Box>
                <Box sx={{ position: "relative", height: { xs: 240, lg: 326 }, bgcolor: "background.default" }}>
                  <Box
                    component="img"
                    src="/brand/flood-liberia-2011.png"
                    alt="Archivo contextual de inundaciones en Costa Rica, 2011. No es una fotografía de esta campaña."
                    sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
                  />
                  <Box
                    sx={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: 0,
                      bgcolor: "text.primary",
                      color: "background.paper",
                      px: 1.25,
                      py: 0.75,
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    Archivo contextual · Costa Rica, 2011 · MadriCR · CC BY-SA 3.0
                  </Box>
                </Box>
              </Box>

              <Box>
                <Typography sx={{ color: "secondary.main", fontSize: 14, fontWeight: 600 }}>
                  {place}&nbsp;&nbsp;/&nbsp;&nbsp;{statusLabel(campaign.status).toUpperCase()}
                </Typography>
                <Typography
                  component="h1"
                  variant="h1"
                  sx={{ mt: 1, fontSize: { xs: 32, lg: 43 }, lineHeight: 1.02, textTransform: "uppercase" }}
                >
                  {campaign.name}
                </Typography>
                <Typography sx={{ mt: 2, maxWidth: 552, fontSize: 16, lineHeight: 1.45, whiteSpace: "pre-wrap" }}>
                  {campaign.emergencyDescription}
                </Typography>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, mt: 3 }}>
                  <Typography sx={{ fontSize: 18, fontWeight: 600 }}>
                    {campaign.goalAmount} {campaign.assetCode} de meta
                  </Typography>
                  <Typography sx={{ fontSize: 16, fontWeight: 600 }}>
                    {campaign.progress.percentLabel}
                  </Typography>
                </Box>
                <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 14, fontWeight: 600 }}>
                  Recaudado {campaign.raisedConfirmed} {campaign.assetCode}. Faltan {campaign.progress.remaining}{" "}
                  {campaign.assetCode}.
                </Typography>
                <Box
                  sx={{ mt: 1.5, height: 9, border: "1px solid", borderColor: "divider", bgcolor: "background.default" }}
                  role="meter"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Progreso ${campaign.progress.percentLabel}`}
                >
                  <Box sx={{ width: `${progress}%`, height: "100%", bgcolor: "primary.main" }} />
                </Box>
                {(campaign.progress.overfunded || campaign.progress.goalReached) && (
                  <Typography sx={{ mt: 1, color: "text.secondary", fontSize: 14 }}>
                    {campaign.progress.overfunded
                      ? "Hay sobrefinanciación. La barra se muestra al 100%."
                      : "Meta alcanzada. Eso no libera fondos automáticamente."}
                  </Typography>
                )}
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 3 }}>
                  <Button
                    component={Link}
                    href={donateHref}
                    variant="contained"
                    color="primary"
                    disabled={!campaign.acceptsDonations}
                    onClick={() => analytics.campaignCtaAportar({ campaignId: id })}
                    sx={{ minHeight: 49, minWidth: { sm: 235 }, px: 2 }}
                  >
                    Donar fondos&nbsp;&nbsp;→
                  </Button>
                  <Button
                    component={Link}
                    href={"/campanas/" + encodeURIComponent(campaign.id) + "/aportar"}
                    variant="outlined"
                    disabled={!acceptsMaterials}
                    sx={{ minHeight: 49, minWidth: { sm: 247 }, px: 2, bgcolor: "background.paper" }}
                  >
                    Aportar materiales
                  </Button>
                </Box>
                {!campaign.acceptsDonations && campaign.donationBlockReason && (
                  <Alert
                    severity={campaign.escrowStatus === "failed" ? "warning" : "info"}
                    sx={{ mt: 2 }}
                    action={
                      campaign.escrowStatus === "failed" ||
                      campaign.escrowStatus === "preparing" ||
                      campaign.escrowStatus === "none" ? (
                        <Button component={Link} href="/organizacion/campanas" color="inherit" size="small">
                          Ir a Mis campañas
                        </Button>
                      ) : undefined
                    }
                  >
                    {campaign.donationBlockReason}
                  </Alert>
                )}
                {!acceptsMaterials && campaign.status !== "active" && materialNeeds.length > 0 && (
                  <Alert severity="info" sx={{ mt: 2 }}>
                    La campaña no está activa; no admite nuevos compromisos materiales.
                  </Alert>
                )}
              </Box>
            </Box>

            <Box
              role="tablist"
              aria-label="Secciones de la campaña"
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: { xs: 2, sm: 4 },
                mt: { xs: 4, lg: 6 },
                borderBottom: "1px solid",
                borderColor: "divider",
              }}
            >
              {panels.map((item) => {
                const selected = panel === item.id;
                return (
                  <Box
                    key={item.id}
                    component="button"
                    type="button"
                    role="tab"
                    id={`tab-${item.id}`}
                    aria-selected={selected}
                    aria-controls={`panel-${item.id}`}
                    onClick={() => setPanel(item.id)}
                    sx={{
                      appearance: "none",
                      border: 0,
                      borderBottom: "3px solid",
                      borderColor: selected ? "primary.main" : "transparent",
                      bgcolor: "transparent",
                      px: 0,
                      pb: 1.25,
                      mb: "-1px",
                      minHeight: 44,
                      color: selected ? "secondary.main" : "text.primary",
                      font: "inherit",
                      fontSize: 15,
                      fontWeight: 600,
                      cursor: "pointer",
                      ...motionSx,
                      "&:hover": { color: "secondary.main" },
                      "&:focus-visible": {
                        outline: "2px solid",
                        outlineColor: "primary.main",
                        outlineOffset: 3,
                      },
                    }}
                  >
                    {item.label}
                  </Box>
                );
              })}
            </Box>

            <Box
              role="tabpanel"
              id={`panel-${panel}`}
              aria-labelledby={`tab-${panel}`}
              sx={{ pt: 4, pb: 2 }}
            >
              {panel === "detalles" && (
                <Box>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
                      gap: 3,
                    }}
                  >
                    <Fact label="Ubicación" value={campaign.location} />
                    <Fact label="Organización" value={campaign.organizationName} />
                    <Fact
                      label="Beneficiarios"
                      value={
                        campaign.beneficiaryCount != null && campaign.beneficiaryUnit
                          ? `${campaign.beneficiaryCount} ${beneficiaryUnitLabel(campaign.beneficiaryUnit)}`
                          : campaign.beneficiaryDescription || "Sin estimación publicada"
                      }
                    />
                  </Box>
                  {campaign.beneficiaryDescription && (
                    <Typography sx={{ mt: 3, maxWidth: 720, whiteSpace: "pre-wrap" }}>
                      {campaign.beneficiaryDescription}
                    </Typography>
                  )}
                  <Typography sx={{ mt: 3, fontSize: 13, fontWeight: 600, color: "secondary.main" }}>
                    USO DE LOS FONDOS
                  </Typography>
                  <Typography sx={{ mt: 1, maxWidth: 720, whiteSpace: "pre-wrap" }}>
                    {campaign.fundPurpose}
                  </Typography>
                  {economicNeed && (
                    <Typography sx={{ mt: 1, color: "text.secondary" }}>
                      {economicNeed.title}
                      {economicNeed.description ? ` · ${economicNeed.description}` : ""}
                    </Typography>
                  )}
                  <Typography sx={{ mt: 2, fontSize: 14, fontWeight: 600 }}>
                    Custodia: {escrowLabel(campaign.escrowStatus)}
                  </Typography>

                  {(dropoffPoints.length > 0 || purchasePoints.length > 0) && (
                    <Box sx={{ mt: 4 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 600, color: "secondary.main" }}>
                        DÓNDE COMPRAR Y DÓNDE ENTREGAR
                      </Typography>
                      <Typography sx={{ mt: 1, maxWidth: 720, color: "text.secondary" }}>
                        Comprar en los puntos sugeridos es opcional. Una tienda no recibe donaciones salvo que también
                        figure como punto de entrega. Datos ilustrativos de Testnet, sin precios en vivo.
                      </Typography>
                      {purchasePoints.length > 0 && (
                        <PointList title="Dónde comprar (opcional)" points={purchasePoints} />
                      )}
                      {dropoffPoints.length > 0 && <PointList title="Dónde entregar" points={dropoffPoints} />}
                    </Box>
                  )}

                  <Box sx={{ mt: 4 }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 600, color: "secondary.main" }}>
                      MATERIALES
                    </Typography>
                    {materialNeeds.length === 0 ? (
                      <Typography sx={{ mt: 1, color: "text.secondary" }}>
                        Esta campaña no publica necesidades materiales activas.
                      </Typography>
                    ) : (
                      <Box sx={{ mt: 1 }}>
                        <Typography sx={{ color: "text.secondary", maxWidth: 720 }}>
                          Un compromiso reserva la cantidad. Solo cuenta como recibido cuando la organización lo
                          confirma en el punto de entrega.
                        </Typography>
                        {materialNeeds.map((need) => {
                          const remaining = need.coverage?.remainingForNew ?? need.quantityRequested ?? "0";
                          const unit = unitLabel(need.unit);
                          return (
                            <Box key={need.id} sx={{ mt: 2, pt: 2, borderTop: "1px solid", borderColor: "divider" }}>
                              <Typography sx={{ fontWeight: 600 }}>{need.itemLabel ?? need.title}</Typography>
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
                              <Typography sx={{ color: "text.secondary", fontSize: 14 }}>
                                {need.presentation ? `${need.presentation} · ` : ""}
                                Solicitado: {need.quantityRequested} {unit}
                                {need.coverage
                                  ? ` · Comprometido: ${need.coverage.committed} · Recibido: ${need.coverage.received} · Distribuido: ${need.coverage.distributed}`
                                  : ""}
                              </Typography>
                              <Typography sx={{ mt: 0.5 }}>
                                Cuánto falta para nuevos compromisos: {remaining} {unit}
                              </Typography>
                              {need.instructions && (
                                <Typography sx={{ mt: 0.5, color: "text.secondary", whiteSpace: "pre-wrap" }}>
                                  {need.instructions}
                                </Typography>
                              )}
                            </Box>
                          );
                        })}
                      </Box>
                    )}
                    <Button
                      component={Link}
                      href={`/organizacion/campanas/${campaign.id}/materiales`}
                      sx={{ mt: 2, minHeight: 44, px: 0, color: "secondary.main", fontWeight: 600 }}
                    >
                      Recepción (organización)
                    </Button>
                  </Box>
                </Box>
              )}

              {panel === "actualizaciones" && (
                <RecordList
                  loading={movements === null}
                  empty="Esta campaña todavía no tiene movimientos públicos."
                  note={sideNote}
                >
                  {movements?.map((movement) => (
                    <Box key={movement.id} sx={{ py: 2, borderTop: "1px solid", borderColor: "divider" }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 600, color: "secondary.main" }}>
                        {movementTypeLabel(movement.type).toUpperCase()} · {movementStatusLabel(movement.status)}
                      </Typography>
                      <Typography sx={{ mt: 0.5, fontWeight: 600 }}>
                        {movement.amount} {movement.assetCode}
                      </Typography>
                      <Typography sx={{ mt: 0.5 }}>{movement.explanation}</Typography>
                      <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 14 }}>
                        {movement.originLabel} → {movement.destinationLabel}
                      </Typography>
                    </Box>
                  ))}
                </RecordList>
              )}

              {panel === "evidencias" && (
                <RecordList
                  loading={evidences === null}
                  empty="Esta campaña todavía no publica evidencias."
                  note={sideNote}
                >
                  {evidences?.map((evidence) => (
                    <Box key={evidence.id} sx={{ py: 2, borderTop: "1px solid", borderColor: "divider" }}>
                      <Typography sx={{ fontWeight: 600 }}>{evidence.title}</Typography>
                      <Typography sx={{ mt: 0.5 }}>{evidence.description}</Typography>
                      <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 14 }}>
                        {evidence.organizationName} · {evidence.reviewStatus}
                      </Typography>
                      {evidence.publicUrl && (
                        <Box
                          component="a"
                          href={evidence.publicUrl}
                          target="_blank"
                          rel="noreferrer"
                          sx={{ display: "inline-block", mt: 1, color: "secondary.main", fontWeight: 600 }}
                        >
                          Abrir archivo
                        </Box>
                      )}
                    </Box>
                  ))}
                </RecordList>
              )}

              {panel === "transparencia" && (
                <Box>
                  {sideNote && !overview && <Typography sx={{ color: "text.secondary" }}>{sideNote}</Typography>}
                  {overview && (
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
                        gap: 3,
                      }}
                    >
                      <Fact label="Recaudado confirmado" value={`${overview.metrics.raisedConfirmed} USDC`} />
                      <Fact label="En custodia" value={`${overview.metrics.inCustody} USDC`} />
                      <Fact label="Desembolsado" value={`${overview.metrics.disbursedConfirmed} USDC`} />
                    </Box>
                  )}
                  <Button
                    component={Link}
                    href={`/transparencia?campaignId=${campaign.id}`}
                    variant="outlined"
                    sx={{ mt: 3, minHeight: 49, bgcolor: "background.paper" }}
                  >
                    Ver transparencia&nbsp;&nbsp;→
                  </Button>
                </Box>
              )}
            </Box>

            <Box
              component="a"
              href={PHOTO_SOURCE}
              target="_blank"
              rel="noreferrer"
              sx={{
                display: "inline-block",
                mt: 2,
                mb: 4,
                color: "secondary.main",
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "none",
                ...motionSx,
                "&:hover": { color: "text.primary" },
                "&:focus-visible": {
                  outline: "2px solid",
                  outlineColor: "primary.main",
                  outlineOffset: 3,
                },
              }}
            >
              Fuente y licencia de la fotografía
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 600, color: "secondary.main" }}>
        {label.toUpperCase()}
      </Typography>
      <Typography sx={{ mt: 1, fontSize: 19, fontWeight: 600 }}>{value}</Typography>
    </Box>
  );
}

function PointList({
  title,
  points,
}: {
  title: string;
  points: MaterialPointPublic[];
}) {
  return (
    <Box sx={{ mt: 2 }}>
      <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
      {points.map((point) => (
        <Box key={point.id} sx={{ mt: 1.5 }}>
          <Typography>{point.name}</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 14 }}>{point.address}</Typography>
          {point.instructions && (
            <Typography sx={{ color: "text.secondary", fontSize: 14, whiteSpace: "pre-wrap" }}>
              {point.instructions}
            </Typography>
          )}
        </Box>
      ))}
    </Box>
  );
}

function RecordList({
  loading,
  empty,
  note,
  children,
}: {
  loading: boolean;
  empty: string;
  note: string;
  children: ReactNode;
}) {
  if (loading) return <CoraLoading message={CORA_LOADING.info} />;
  if (Children.count(children) === 0) {
    return <Typography sx={{ color: "text.secondary" }}>{note || empty}</Typography>;
  }
  return <Box>{children}</Box>;
}
