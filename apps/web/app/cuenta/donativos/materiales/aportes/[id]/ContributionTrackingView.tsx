"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Link from "next/link";
import type {
  MaterialChatThread,
  MaterialContributionDetail,
} from "@humanitarian-platform/shared";
import { SiteHeader } from "../../../../../../src/components/SiteHeader";
import { useSessionProfile } from "../../../../../../src/auth/useSessionProfile";
import {
  createMaterialPackages,
  getMyMaterialContribution,
  listContributionChat,
  markContributionInTransit,
  postContributionChat,
} from "../../../../../../src/materials/api";
import { pledgeStatusLabel, unitLabel } from "../../../../../../src/materials/labels";

export default function ContributionTrackingView({
  contributionId,
}: {
  contributionId: string;
}) {
  const { ready, session, token } = useSessionProfile();
  const [item, setItem] = useState<MaterialContributionDetail | null>(null);
  const [chat, setChat] = useState<MaterialChatThread | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const load = useCallback(
    async (auth: string, signal?: AbortSignal) => {
      const [detail, thread] = await Promise.all([
        getMyMaterialContribution(auth, contributionId, signal),
        listContributionChat(auth, contributionId, signal),
      ]);
      if (signal?.aborted) return;
      setItem(detail);
      setChat(thread);
    },
    [contributionId],
  );

  useEffect(() => {
    if (!token) return;
    const abort = new AbortController();
    void load(token, abort.signal).catch((cause) => {
      if (!abort.signal.aborted) {
        setError(cause instanceof Error ? cause.message : "No se pudo cargar el aporte");
      }
    });
    return () => abort.abort();
  }, [token, load]);

  async function run(action: () => Promise<void>) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      await action();
      await load(token);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar");
    } finally {
      setBusy(false);
    }
  }

  const unpackaged =
    item?.lines.filter(
      (line) => Number(line.quantity) - Number(line.quantityPackaged) > 0,
    ) ?? [];

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Stack spacing={2}>
          <Typography variant="h4" component="h1">
            Seguimiento del aporte
          </Typography>
          {!ready && <Typography>Consultando sesión…</Typography>}
          {ready && !session && (
            <Button component={Link} href="/cuenta" variant="contained">
              Entrar en Mi cuenta
            </Button>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          {item && (
            <>
              <Typography>
                Código {item.publicCode} · {pledgeStatusLabel(item.status)}
              </Typography>
              <Typography color="text.secondary">
                {item.campaignName}
                {item.point ? ` · ${item.point.name}` : ""}
              </Typography>
              {item.demo && (
                <Alert severity="info">
                  Campaña ilustrativa (demo). El estado no es una ubicación GPS.
                </Alert>
              )}
              <Stack component="ul" spacing={1} sx={{ pl: 3 }}>
                {item.lines.map((line) => (
                  <li key={line.id}>
                    <Typography>
                      {line.itemLabel}: {line.quantity} {unitLabel(line.unit)} ·
                      etiquetado {line.quantityPackaged} · recibido{" "}
                      {line.quantityReceived}
                    </Typography>
                  </li>
                ))}
              </Stack>
              <Stack component="ol" spacing={1} sx={{ pl: 3 }}>
                {item.events.map((event) => (
                  <li key={event.id}>
                    <Typography variant="body2">
                      {mounted
                        ? new Date(event.occurredAt).toLocaleString("es-CR")
                        : event.occurredAt}{" "}
                      ·{" "}
                      {event.note}
                    </Typography>
                  </li>
                ))}
              </Stack>
              {unpackaged.length > 0 && token && (
                <Button
                  variant="contained"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await createMaterialPackages(token, item.id, {
                        packages: [
                          {
                            contents: unpackaged.map((line) => ({
                              lineId: line.id,
                              quantity: String(
                                Math.round(
                                  (Number(line.quantity) -
                                    Number(line.quantityPackaged)) *
                                    10000,
                                ) / 10000,
                              ),
                            })),
                          },
                        ],
                      });
                    })
                  }
                >
                  Etiquetar lo pendiente en un paquete
                </Button>
              )}
              {item.packages.length > 0 && (
                <Alert severity="info">
                  Cada paquete tiene un número (ej.{" "}
                  <Box component="span" sx={{ fontFamily: "monospace" }}>
                    {item.packages[0]?.publicCode}
                  </Box>
                  ). Pegá el QR o escribí ese número en el paquete — con una de
                  las dos alcanza para que la organización lo reciba.
                </Alert>
              )}
              {item.packages.length > 0 && (
                <Button
                  component={Link}
                  href={
                    "/cuenta/donativos/materiales/aportes/" +
                    encodeURIComponent(item.id) +
                    "/etiquetas"
                  }
                  variant="contained"
                >
                  Ver etiquetas (QR o número)
                </Button>
              )}
              {item.packages.length > 0 &&
                !["received", "distributed", "cancelled"].includes(item.status) && (
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await markContributionInTransit(token!, item.id);
                      })
                    }
                  >
                    Marcar en tránsito
                  </Button>
                )}
              <Typography variant="h6" component="h2">
                Mensajes con la organización
              </Typography>
              <Stack component="ul" spacing={1} sx={{ pl: 3 }}>
                {(chat?.messages ?? []).map((entry) => (
                  <li key={entry.id}>
                    <Typography variant="body2">
                      {entry.mine ? "Vos" : "Organización"} ·{" "}
                      {mounted
                        ? new Date(entry.createdAt).toLocaleString("es-CR")
                        : entry.createdAt}
                    </Typography>
                    <Typography>{entry.body}</Typography>
                  </li>
                ))}
              </Stack>
              {token && (
                <Stack
                  component="form"
                  spacing={1}
                  onSubmit={(event) => {
                    event.preventDefault();
                    const text = message.trim();
                    if (!text) return;
                    void run(async () => {
                      await postContributionChat(token, item.id, text);
                      setMessage("");
                    });
                  }}
                >
                  <TextField
                    label="Mensaje"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    multiline
                    minRows={2}
                  />
                  <Button type="submit" variant="contained" disabled={busy || !message.trim()}>
                    Enviar
                  </Button>
                </Stack>
              )}
              <Button component={Link} href="/cuenta/donativos?tab=materiales">
                Volver al historial
              </Button>
            </>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
