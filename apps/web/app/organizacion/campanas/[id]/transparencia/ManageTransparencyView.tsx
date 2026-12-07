"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SiteHeader } from "../../../../../src/platform/organisms/SiteHeader";
import { useSessionProfile } from "../../../../../src/auth/useSessionProfile";
import {
  confirmDisbursement,
  createDisbursement,
  createEvidence,
  listDisbursements,
  transitionDisbursement,
  type Disbursement,
} from "../../../../../src/transparency/api";
import { movementStatusLabel } from "../../../../../src/transparency/labels";

type LoadState =
  | { status: "loading"; key: string }
  | { status: "ok"; key: string; items: Disbursement[] }
  | { status: "error"; key: string; message: string };

export default function ManageTransparencyView() {
  const params = useParams<{ id: string }>();
  const campaignId = params.id;
  const { session, ready, token } = useSessionProfile();
  const [reloadToken, setReloadToken] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [justification, setJustification] = useState("");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceDescription, setEvidenceDescription] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const queryKey = useMemo(
    () => JSON.stringify({ campaignId, reloadToken }),
    [campaignId, reloadToken],
  );
  const [state, setState] = useState<LoadState>({
    status: "loading",
    key: queryKey,
  });

  useEffect(() => {
    const parsed = JSON.parse(queryKey) as { campaignId: string };
    if (!parsed.campaignId) return;
    const abort = new AbortController();
    void listDisbursements(parsed.campaignId, abort.signal)
      .then((items) => {
        if (!abort.signal.aborted) {
          setState({ status: "ok", key: queryKey, items });
        }
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setState({
          status: "error",
          key: queryKey,
          message:
            cause instanceof Error ? cause.message : "Error al cargar",
        });
      });
    return () => abort.abort();
  }, [queryKey]);

  const items =
    state.key === queryKey && state.status === "ok" ? state.items : [];
  const loadError =
    state.key === queryKey && state.status === "error" ? state.message : "";

  function refresh() {
    setReloadToken((value) => value + 1);
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4" component="h1">
            Gestionar trazabilidad
          </Typography>
          <Typography color="text.secondary">
            Registrá solicitudes de desembolso y evidencias públicas. La
            confirmación on-chain no ejecuta el pago: solo documenta un hash ya
            confirmado en Testnet.
          </Typography>
          <Button
            component={Link}
            href={`/transparencia?campaignId=${campaignId}`}
            variant="outlined"
            sx={{ alignSelf: "flex-start" }}
          >
            Ver vista pública
          </Button>
          <Button component={Link} href={`/organizacion/campanas/${campaignId}/custodia`}
            variant="contained" sx={{ alignSelf: "flex-start" }}>
            Verificación y liberación del escrow
          </Button>

          {ready && !session && (
            <Alert severity="info">
              Iniciá sesión en{" "}
              <Button component={Link} href="/cuenta">
                Mi cuenta
              </Button>
            </Alert>
          )}
          {(error || loadError) && (
            <Alert severity="error">{error || loadError}</Alert>
          )}
          {notice && <Alert severity="success">{notice}</Alert>}

          {token && (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Nueva solicitud de desembolso
              </Typography>
              <Stack
                spacing={2}
                component="form"
                onSubmit={(event) => {
                  event.preventDefault();
                  setBusy(true);
                  void createDisbursement(token, campaignId, {
                    amount,
                    recipientLabel: recipient,
                    justification,
                    demo: false,
                  })
                    .then(() => {
                      setNotice("Solicitud registrada.");
                      setAmount("");
                      setRecipient("");
                      setJustification("");
                      refresh();
                    })
                    .catch((cause) =>
                      setError(
                        cause instanceof Error
                          ? cause.message
                          : "No se pudo crear",
                      ),
                    )
                    .finally(() => setBusy(false));
                }}
              >
                <TextField
                  label="Monto USDC"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="Destinatario autorizado"
                  value={recipient}
                  onChange={(event) => setRecipient(event.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="Justificación"
                  value={justification}
                  onChange={(event) => setJustification(event.target.value)}
                  required
                  fullWidth
                  multiline
                  minRows={3}
                />
                <Button type="submit" variant="contained" disabled={busy}>
                  {busy ? "Guardando…" : "Registrar solicitud"}
                </Button>
              </Stack>
            </Paper>
          )}

          <Stack spacing={2}>
            {items.map((item) => (
              <Paper key={item.id} variant="outlined" sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 600 }}>
                  {item.amount} USDC · {movementStatusLabel(item.status)}
                </Typography>
                <Typography variant="body2">{item.recipientLabel}</Typography>
                {token && (
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ mt: 1, flexWrap: "wrap" }}
                  >
                    {item.status === "requested" && (
                      <Button
                        size="small"
                        onClick={() =>
                          void transitionDisbursement(
                            token,
                            campaignId,
                            item.id,
                            {
                              status: "in_review",
                              reason: "Pasa a revisión",
                            },
                          ).then(refresh)
                        }
                      >
                        Enviar a revisión
                      </Button>
                    )}
                    {item.status === "in_review" && (
                      <Button
                        size="small"
                        onClick={() =>
                          void transitionDisbursement(
                            token,
                            campaignId,
                            item.id,
                            {
                              status: "approved",
                              reason: "Aprobado por la organización",
                            },
                          ).then(refresh)
                        }
                      >
                        Aprobar
                      </Button>
                    )}
                    {item.status === "approved" && (
                      <Button
                        size="small"
                        onClick={() =>
                          void transitionDisbursement(
                            token,
                            campaignId,
                            item.id,
                            {
                              status: "submitted",
                              reason: "Operación enviada a Testnet",
                            },
                          ).then(refresh)
                        }
                      >
                        Marcar enviada
                      </Button>
                    )}
                    {(item.status === "submitted" ||
                      item.status === "approved") && (
                      <Button
                        size="small"
                        onClick={() => {
                          const txHash = window.prompt(
                            "Hash confirmado en Stellar (64 hex):",
                          );
                          if (!txHash) return;
                          void confirmDisbursement(
                            token,
                            campaignId,
                            item.id,
                            {
                              txHash,
                              operationIndex: 0,
                              reason:
                                "Confirmación registrada desde el panel",
                            },
                          )
                            .then(() => {
                              setNotice(
                                "Desembolso confirmado en el registro.",
                              );
                              refresh();
                            })
                            .catch((cause) =>
                              setError(
                                cause instanceof Error
                                  ? cause.message
                                  : "No se pudo confirmar",
                              ),
                            );
                        }}
                      >
                        Confirmar on-chain
                      </Button>
                    )}
                  </Stack>
                )}
              </Paper>
            ))}
          </Stack>

          {token && (
            <Paper variant="outlined" sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Publicar evidencia
              </Typography>
              <Stack
                spacing={2}
                component="form"
                onSubmit={(event) => {
                  event.preventDefault();
                  setBusy(true);
                  void createEvidence(token, campaignId, {
                    title: evidenceTitle,
                    description: evidenceDescription,
                    fileKind: evidenceUrl ? "link" : "text",
                    publicUrl: evidenceUrl || null,
                    visibility: "public",
                    reviewStatus: "approved",
                  })
                    .then(() => {
                      setNotice("Evidencia pública registrada.");
                      setEvidenceTitle("");
                      setEvidenceDescription("");
                      setEvidenceUrl("");
                    })
                    .catch((cause) =>
                      setError(
                        cause instanceof Error
                          ? cause.message
                          : "No se pudo publicar",
                      ),
                    )
                    .finally(() => setBusy(false));
                }}
              >
                <TextField
                  label="Título"
                  value={evidenceTitle}
                  onChange={(event) => setEvidenceTitle(event.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="Descripción"
                  value={evidenceDescription}
                  onChange={(event) =>
                    setEvidenceDescription(event.target.value)
                  }
                  required
                  fullWidth
                  multiline
                  minRows={3}
                />
                <TextField
                  label="URL HTTPS pública (opcional)"
                  value={evidenceUrl}
                  onChange={(event) => setEvidenceUrl(event.target.value)}
                  fullWidth
                  helperText="No subas documentos sensibles. Solo enlaces HTTPS ya públicos y autorizados."
                />
                <Button type="submit" variant="contained" disabled={busy}>
                  Publicar evidencia
                </Button>
              </Stack>
            </Paper>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
