"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  FormControl,
  InputLabel,
  LinearProgress,
  Link as MuiLink,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import Link from "next/link";
import type {
  CampaignStatus,
  EscrowPrepStatus,
} from "@humanitarian-platform/shared";
import { SiteHeader } from "../../src/platform/organisms/SiteHeader";
import { CampaignApiError } from "../../src/campaigns/api";
import { statusLabel, escrowLabel } from "../../src/campaigns/labels";
import {
  getTransparency,
  listDisbursements,
  listEvidences,
  listMovements,
  type Disbursement,
  type Evidence,
  type Movement,
  type TransparencyOverview,
} from "../../src/transparency/api";
import {
  abbreviate,
  copyText,
  movementStatusLabel,
  movementTypeLabel,
  syncStatusLabel,
} from "../../src/transparency/labels";
import { analytics } from "../../src/lib/analytics";

export default function TransparencyView() {
  const params = useSearchParams();
  const campaignId = params.get("campaignId")?.trim() ?? "";
  const [overview, setOverview] = useState<TransparencyOverview | null>(null);
  const [overviewError, setOverviewError] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [total, setTotal] = useState(0);
  const [movementsError, setMovementsError] = useState("");
  const [disbursements, setDisbursements] = useState<Disbursement[]>([]);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    analytics.transparenciaView();
  }, []);

  const movementKey = useMemo(
    () => JSON.stringify({ campaignId, type, status, page }),
    [campaignId, type, status, page],
  );

  useEffect(() => {
    if (!campaignId) return;
    const abort = new AbortController();
    void getTransparency(campaignId, abort.signal)
      .then((data) => {
        if (!abort.signal.aborted) {
          setOverview(data);
          setOverviewError("");
        }
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setOverview(null);
        setOverviewError(
          cause instanceof CampaignApiError
            ? cause.message
            : "No se pudo cargar la transparencia.",
        );
      });
    return () => abort.abort();
  }, [campaignId]);

  useEffect(() => {
    if (!campaignId) return;
    const abort = new AbortController();
    const parsed = JSON.parse(movementKey) as {
      type: string;
      status: string;
      page: number;
    };
    void listMovements(campaignId, {
      type: parsed.type || undefined,
      status: parsed.status || undefined,
      page: parsed.page,
      pageSize: 10,
      signal: abort.signal,
    })
      .then((data) => {
        if (abort.signal.aborted) return;
        setMovements(data.items);
        setTotal(data.total);
        setMovementsError("");
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setMovements([]);
        setMovementsError(
          cause instanceof Error ? cause.message : "Error al cargar movimientos",
        );
      });
    return () => abort.abort();
  }, [campaignId, movementKey]);

  useEffect(() => {
    if (!campaignId) return;
    const abort = new AbortController();
    void Promise.all([
      listDisbursements(campaignId, abort.signal),
      listEvidences(campaignId, abort.signal),
    ])
      .then(([nextDisbursements, nextEvidences]) => {
        if (abort.signal.aborted) return;
        setDisbursements(nextDisbursements);
        setEvidences(nextEvidences);
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          setNotice(
            "Se conservan los datos ya cargados; no se pudieron actualizar desembolsos o evidencias.",
          );
        }
      });
    return () => abort.abort();
  }, [campaignId]);

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom>
              Transparencia y trazabilidad
            </Typography>
            <Typography color="text.secondary">
              Consulta pública de recaudación, custodia, desembolsos y evidencias
              en Stellar Testnet. Esta pantalla no ejecuta pagos.
            </Typography>
          </Box>

          {!campaignId && (
            <Alert severity="info">
              Abrí la transparencia desde el detalle de una campaña o agregá
              `?campaignId=` a la URL.
            </Alert>
          )}

          {overviewError && (
            <Alert
              severity="warning"
              action={
                campaignId ? (
                  <Button component={Link} href={`/campanas/${campaignId}`}>
                    Volver a la campaña
                  </Button>
                ) : undefined
              }
            >
              {overviewError}
            </Alert>
          )}

          {overview && (
            <>
              <Paper variant="outlined" sx={{ p: 3 }}>
                <Stack spacing={1.5}>
                  <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                    <Chip
                      label={statusLabel(
                        overview.campaign.status as CampaignStatus,
                      )}
                    />
                    <Chip
                      variant="outlined"
                      label={escrowLabel(
                        overview.campaign.escrowStatus as EscrowPrepStatus,
                      )}
                    />
                    <Chip
                      color="warning"
                      variant="outlined"
                      label="Red: Stellar Testnet"
                    />
                    <Chip
                      variant="outlined"
                      label={syncStatusLabel(overview.sync.status)}
                    />
                  </Stack>
                  <Typography variant="h5">{overview.campaign.name}</Typography>
                  <Typography color="text.secondary">
                    {overview.campaign.organizationName} ·{" "}
                    {overview.campaign.location}
                  </Typography>
                  <Typography>
                    <strong>Emergencia:</strong>{" "}
                    {overview.campaign.emergencySummary}
                  </Typography>
                  <Typography>
                    <strong>Población beneficiaria:</strong>{" "}
                    {overview.campaign.beneficiarySummary}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Última actualización financiera:{" "}
                    {new Date(
                      overview.sync.financialUpdatedAt,
                    ).toLocaleString()}{" "}
                    · {overview.sync.sourceNote}
                  </Typography>
                  {overview.sync.lastError && (
                    <Alert severity="warning">{overview.sync.lastError}</Alert>
                  )}
                  <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                    <Button
                      component={Link}
                      href={`/campanas/${overview.campaign.id}`}
                      variant="outlined"
                    >
                      Ver campaña
                    </Button>
                    {overview.links.stellarContract && (
                      <Button
                        component={MuiLink}
                        href={overview.links.stellarContract}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Contrato en Stellar Expert
                      </Button>
                    )}
                    {overview.links.trustlessWorkViewer && (
                      <Button
                        component={MuiLink}
                        href={overview.links.trustlessWorkViewer}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Visor Trustless Work
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Paper>

              <Box
                sx={{
                  display: "grid",
                  gap: 2,
                  gridTemplateColumns: {
                    xs: "1fr",
                    md: "repeat(2, 1fr)",
                    lg: "repeat(4, 1fr)",
                  },
                }}
              >
                {(
                  [
                    [
                      "Recaudado confirmado",
                      overview.metrics.raisedConfirmed,
                      overview.metrics.definitions.raisedConfirmed,
                    ],
                    [
                      "En custodia",
                      overview.metrics.inCustody,
                      overview.metrics.definitions.inCustody,
                    ],
                    [
                      "Desembolsado confirmado",
                      overview.metrics.disbursedConfirmed,
                      overview.metrics.definitions.disbursedConfirmed,
                    ],
                    [
                      "Meta",
                      overview.metrics.goalAmount,
                      `Progreso ${overview.metrics.progress.percentLabel}. Activo USDC de prueba.`,
                    ],
                  ] as const
                ).map(([title, value, help]) => (
                  <Paper key={title} variant="outlined" sx={{ p: 2.5 }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      {title}
                    </Typography>
                    <Typography variant="h5" sx={{ my: 1 }}>
                      {value} USDC
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {help}
                    </Typography>
                  </Paper>
                ))}
              </Box>

              {overview.metrics.impact && (
                <Paper variant="outlined" sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Impacto humanitario
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Métricas de impacto derivadas de los registros del módulo de
                    transparencia, más allá de lo financiero.
                  </Typography>
                  <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap" }}>
                    <Typography variant="body1">
                      <strong>Desembolsos confirmados:</strong>{" "}
                      {overview.metrics.impact.disbursementsConfirmed}
                    </Typography>
                    <Typography variant="body1">
                      <strong>Proveedores pagados:</strong>{" "}
                      {overview.metrics.impact.suppliersPaid}
                    </Typography>
                    <Typography variant="body1">
                      <strong>Evidencias aprobadas:</strong>{" "}
                      {overview.metrics.impact.evidencesApproved}
                    </Typography>
                  </Stack>
                </Paper>
              )}

              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Progreso de recaudación
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={overview.metrics.progress.barPercent}
                  sx={{ mb: 1 }}
                />
                <Typography variant="body2" color="text.secondary">
                  {overview.metrics.progress.percentLabel} · faltan{" "}
                  {overview.metrics.progress.remaining} USDC
                  {overview.metrics.progress.goalReached
                    ? " · Meta alcanzada; esto no libera fondos."
                    : ""}
                </Typography>
                {overview.metrics.refundedConfirmed !== "0" && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    Devoluciones confirmadas:{" "}
                    {overview.metrics.refundedConfirmed} USDC (separadas del
                    desembolso).
                  </Typography>
                )}
              </Paper>

              {overview.materials && overview.materials.items.length > 0 && (
                <Paper variant="outlined" sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Materiales
                  </Typography>
                  <Alert severity="info" sx={{ mb: 2 }}>
                    {overview.materials.note}
                  </Alert>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Ítem</TableCell>
                        <TableCell align="right">Solicitado</TableCell>
                        <TableCell align="right">Comprometido</TableCell>
                        <TableCell align="right">Recibido</TableCell>
                        <TableCell align="right">Distribuido</TableCell>
                        <TableCell align="right">Disponible</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {overview.materials.items.map((item) => (
                        <TableRow key={item.needId}>
                          <TableCell>
                            {item.itemLabel}
                            <Typography
                              component="span"
                              variant="body2"
                              color="text.secondary"
                              sx={{ display: "block" }}
                            >
                              {item.title} · {item.unit}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">{item.requested}</TableCell>
                          <TableCell align="right">{item.committed}</TableCell>
                          <TableCell align="right">{item.received}</TableCell>
                          <TableCell align="right">{item.distributed ?? "0"}</TableCell>
                          <TableCell align="right">{item.remaining}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Paper>
              )}

              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Destino de los fondos
                </Typography>
                <Typography sx={{ whiteSpace: "pre-wrap", mb: 1 }}>
                  {overview.destination.declaredPurpose}
                </Typography>
                <Alert severity="info">{overview.destination.note}</Alert>
              </Paper>

              <Paper variant="outlined" sx={{ p: 3 }}>
                <Stack spacing={2}>
                  <Typography variant="h6">Historial de movimientos</Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <FormControl fullWidth>
                      <InputLabel id="movement-type">Tipo</InputLabel>
                      <Select
                        labelId="movement-type"
                        label="Tipo"
                        value={type}
                        onChange={(event) => {
                          setType(event.target.value);
                          setPage(1);
                        }}
                      >
                        <MenuItem value="">Todos</MenuItem>
                        <MenuItem value="donation_custody">
                          Donativo en custodia
                        </MenuItem>
                        <MenuItem value="disbursement">Desembolso</MenuItem>
                        <MenuItem value="refund">Devolución</MenuItem>
                      </Select>
                    </FormControl>
                    <TextField
                      label="Estado"
                      value={status}
                      onChange={(event) => {
                        setStatus(event.target.value);
                        setPage(1);
                      }}
                      fullWidth
                      helperText="Ejemplo: confirmed, submitted, requested"
                    />
                  </Stack>
                  {movementsError && (
                    <Alert severity="error">{movementsError}</Alert>
                  )}
                  {!movementsError && movements.length === 0 && (
                    <Alert severity="info">
                      No hay movimientos para este filtro.
                    </Alert>
                  )}

                  <Box sx={{ display: { xs: "none", md: "block" }, overflowX: "auto" }}>
                    <Table size="small" aria-label="Movimientos económicos">
                      <TableHead>
                        <TableRow>
                          <TableCell>Fecha</TableCell>
                          <TableCell>Tipo</TableCell>
                          <TableCell>Monto</TableCell>
                          <TableCell>Estado</TableCell>
                          <TableCell>Origen → destino</TableCell>
                          <TableCell>Transacción</TableCell>
                          <TableCell>Explorer</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {movements.map((item) => (
                          <TableRow key={`${item.type}-${item.id}`}>
                            <TableCell>
                              {new Date(item.occurredAt).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              {movementTypeLabel(item.type)}
                              {item.demo ? " · demo" : ""}
                            </TableCell>
                            <TableCell>
                              {item.amount} {item.assetCode}
                            </TableCell>
                            <TableCell>
                              {movementStatusLabel(item.status)}
                            </TableCell>
                            <TableCell>
                              {item.originLabel} → {item.destinationLabel}
                            </TableCell>
                            <TableCell>
                              {item.txHash ? (
                                <Button
                                  size="small"
                                  onClick={() =>
                                    void copyText(item.txHash!).then(() =>
                                      setNotice("Hash copiado."),
                                    )
                                  }
                                >
                                  {abbreviate(item.txHash)}
                                </Button>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                            <TableCell>
                              {item.explorerUrl ? (
                                <Button
                                  size="small"
                                  component={MuiLink}
                                  href={item.explorerUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  Ver
                                </Button>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Box>

                  <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
                    {movements.map((item) => (
                      <Paper key={`m-${item.id}`} variant="outlined" sx={{ p: 2 }}>
                        <Typography sx={{ fontWeight: 600 }}>
                          {movementTypeLabel(item.type)} · {item.amount}{" "}
                          {item.assetCode}
                        </Typography>
                        <Typography variant="body2">
                          {new Date(item.occurredAt).toLocaleString()} ·{" "}
                          {movementStatusLabel(item.status)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {item.originLabel} → {item.destinationLabel}
                        </Typography>
                        <Typography variant="body2">{item.explanation}</Typography>
                        {item.txHash && (
                          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                            <Button
                              size="small"
                              onClick={() =>
                                void copyText(item.txHash!).then(() =>
                                  setNotice("Hash copiado."),
                                )
                              }
                            >
                              Copiar {abbreviate(item.txHash)}
                            </Button>
                            {item.explorerUrl && (
                              <Button
                                size="small"
                                component={MuiLink}
                                href={item.explorerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Explorer
                              </Button>
                            )}
                          </Stack>
                        )}
                      </Paper>
                    ))}
                  </Stack>

                  {total > 10 && (
                    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                      <Button
                        disabled={page <= 1}
                        onClick={() => setPage((value) => value - 1)}
                      >
                        Anterior
                      </Button>
                      <Typography>
                        Página {page} de {totalPages}
                      </Typography>
                      <Button
                        disabled={page >= totalPages}
                        onClick={() => setPage((value) => value + 1)}
                      >
                        Siguiente
                      </Button>
                    </Stack>
                  )}
                </Stack>
              </Paper>

              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Desembolsos
                </Typography>
                {disbursements.length === 0 ? (
                  <Alert severity="info">
                    Todavía no hay solicitudes de desembolso publicables.
                  </Alert>
                ) : (
                  <Stack spacing={2}>
                    {disbursements.map((item) => (
                      <Paper key={item.id} variant="outlined" sx={{ p: 2 }}>
                        <Typography sx={{ fontWeight: 600 }}>
                          {item.amount} {item.assetCode} ·{" "}
                          {movementStatusLabel(item.status)}
                        </Typography>
                        <Typography variant="body2">
                          Destinatario autorizado: {item.recipientLabel}
                        </Typography>
                        <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                          {item.justification}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Solicitado:{" "}
                          {new Date(item.requestedAt).toLocaleString()}
                          {item.confirmedAt
                            ? ` · Confirmado: ${new Date(item.confirmedAt).toLocaleString()}`
                            : ""}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {item.timelineNote}
                        </Typography>
                        {item.explorerUrl && (
                          <Button
                            size="small"
                            component={MuiLink}
                            href={item.explorerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{ mt: 1 }}
                          >
                            Ver desembolso en Stellar Expert
                          </Button>
                        )}
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Paper>

              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Evidencias públicas
                </Typography>
                {evidences.length === 0 ? (
                  <Alert severity="info">
                    No hay evidencias públicas revisadas para esta campaña.
                  </Alert>
                ) : (
                  <Stack spacing={2}>
                    {evidences.map((item) => (
                      <Paper key={item.id} variant="outlined" sx={{ p: 2 }}>
                        <Typography sx={{ fontWeight: 600 }}>
                          {item.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {item.organizationName} ·{" "}
                          {new Date(item.createdAt).toLocaleString()} ·{" "}
                          {item.reviewStatus}
                        </Typography>
                        <Typography sx={{ whiteSpace: "pre-wrap", my: 1 }}>
                          {item.description}
                        </Typography>
                        {item.fileKind === "image" && item.publicUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.publicUrl}
                            alt={item.title}
                            style={{
                              maxWidth: "100%",
                              maxHeight: 320,
                              objectFit: "contain",
                            }}
                          />
                        )}
                        {item.publicUrl && (
                          <Button
                            size="small"
                            component={MuiLink}
                            href={item.publicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Abrir archivo
                          </Button>
                        )}
                        {item.integrityNote && (
                          <Typography
                            variant="caption"
                            sx={{ display: "block" }}
                          >
                            {item.integrityNote}
                          </Typography>
                        )}
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Paper>
            </>
          )}

          {notice && (
            <Typography role="status" color="text.secondary">
              {notice}
            </Typography>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
