"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type {
  MaterialChatThread,
  MaterialContributionDetail,
} from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../../../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../../../../src/platform/organisms/SiteHeader";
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
  const pathname = usePathname();
  const [item, setItem] = useState<MaterialContributionDetail | null>(null);
  const [chat, setChat] = useState<MaterialChatThread | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function reload(auth: string) {
    const [detail, thread] = await Promise.all([
      getMyMaterialContribution(auth, contributionId),
      listContributionChat(auth, contributionId),
    ]);
    setItem(detail);
    setChat(thread);
  }

  useEffect(() => {
    if (!token) return;
    const abort = new AbortController();
    void Promise.all([
      getMyMaterialContribution(token, contributionId, abort.signal),
      listContributionChat(token, contributionId, abort.signal),
    ])
      .then(([detail, thread]) => {
        if (abort.signal.aborted) return;
        setItem(detail);
        setChat(thread);
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setError(
          cause instanceof Error ? cause.message : "No se pudo cargar el aporte",
        );
      });
    return () => abort.abort();
  }, [token, contributionId]);

  async function run(action: () => Promise<void>) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      await action();
      await reload(token);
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

  const labelsHref =
    "/cuenta/donativos/materiales/aportes/" +
    encodeURIComponent(item?.id ?? contributionId) +
    "/etiquetas";

  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Typography sx={{ color: "secondary.main", fontWeight: 600, fontSize: 13, letterSpacing: 0.6 }}>
          MI CUENTA
        </Typography>
        <Typography variant="h1" sx={{ mt: 1, fontSize: { xs: 36, sm: 48, md: 56 } }}>
          DETALLE DEL APORTE
        </Typography>
        {item && (
          <Typography sx={{ mt: 1, color: "text.secondary", fontSize: 17, overflowWrap: "anywhere" }}>
            {item.publicCode} · {item.campaignName}
          </Typography>
        )}
        <Box sx={{ mt: 3 }}>
          {!ready && <CoraLoading message={CORA_LOADING.info} />}
          {ready && !session && (
            <Button
              component={Link}
              href={"/cuenta?next=" + encodeURIComponent(pathname)}
              variant="contained"
              color="primary"
              sx={{ minHeight: 49 }}
            >
              Entrar en Mi cuenta
            </Button>
          )}
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          {item && (
            <>
              {item.demo && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Campaña ilustrativa (demo). El estado no es una ubicación GPS.
                </Alert>
              )}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1fr)" },
                  gap: 2,
                  alignItems: "start",
                }}
              >
                <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", p: { xs: 2, md: 3 }, minWidth: 0 }}>
                  <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>SEGUIMIENTO</Typography>
                  <Typography sx={{ mt: 2, fontWeight: 600 }}>Estado</Typography>
                  <Box sx={{ mt: 1, bgcolor: "background.paper", border: 1, borderColor: "divider", px: 1.5, py: 1 }}>
                    {pledgeStatusLabel(item.status)}
                  </Box>
                  <Typography sx={{ mt: 2, fontWeight: 600 }}>Entrega</Typography>
                  <Typography sx={{ mt: 0.5 }}>
                    {item.point ? `${item.point.name}${item.point.address ? ` · ${item.point.address}` : ""}` : "Sin punto de recepción"}
                  </Typography>
                  <Stack component="ul" spacing={1} sx={{ mt: 2, pl: 2.5 }}>
                    {item.lines.map((line) => (
                      <Typography component="li" key={line.id}>
                        {line.itemLabel}: {line.quantity} {unitLabel(line.unit)} · etiquetado {line.quantityPackaged} · recibido {line.quantityReceived}
                      </Typography>
                    ))}
                  </Stack>
                  {item.packages.length > 0 && (
                    <Stack spacing={0.5} sx={{ mt: 2 }}>
                      {item.packages.map((pkg) => (
                        <Typography key={pkg.id} sx={{ fontFamily: "monospace", overflowWrap: "anywhere" }}>
                          {pkg.publicCode}
                        </Typography>
                      ))}
                    </Stack>
                  )}
                  <Stack component="ol" spacing={1} sx={{ mt: 2, pl: 2.5 }}>
                    {item.events.map((event) => (
                      <Typography component="li" key={event.id} variant="body2">
                        {new Date(event.occurredAt).toLocaleString("es-CR")} · {event.note}
                      </Typography>
                    ))}
                  </Stack>
                  {item.packages.length > 0 && (
                    <Button component={Link} href={labelsHref} sx={{ mt: 2, px: 0 }}>
                      Ver etiquetas →
                    </Button>
                  )}
                </Box>
                <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", p: { xs: 2, md: 3 }, minWidth: 0 }}>
                  <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>MENSAJES</Typography>
                  {(chat?.messages.length ?? 0) === 0 && (
                    <Typography sx={{ mt: 2, color: "text.secondary" }}>Aún no hay mensajes.</Typography>
                  )}
                  <Stack component="ul" spacing={1.5} sx={{ mt: 2, pl: 2.5 }}>
                    {(chat?.messages ?? []).map((entry) => (
                      <Box component="li" key={entry.id}>
                        <Typography variant="body2" color="text.secondary">
                          {entry.mine ? "Vos" : "Organización"} · {new Date(entry.createdAt).toLocaleString("es-CR")}
                        </Typography>
                        <Typography>{entry.body}</Typography>
                      </Box>
                    ))}
                  </Stack>
                  {token && (
                    <Stack
                      component="form"
                      spacing={1}
                      sx={{ mt: 2 }}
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
                        placeholder="Escribí a la organización"
                        multiline
                        minRows={2}
                        fullWidth
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            borderRadius: 0,
                            bgcolor: "background.paper",
                            "& fieldset": { borderRadius: 0 },
                          },
                        }}
                      />
                      <Button type="submit" variant="contained" color="primary" disabled={busy || !message.trim()} sx={{ minHeight: 49, alignSelf: "flex-start" }}>
                        Enviar
                      </Button>
                    </Stack>
                  )}
                </Box>
              </Box>
              {item.packages.length > 0 && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  Cada paquete tiene un número (ej.{" "}
                  <Box component="span" sx={{ fontFamily: "monospace" }}>{item.packages[0]?.publicCode}</Box>
                  ). Pegá el QR o escribí ese número en el paquete. Con una de las dos alcanza para que la organización lo reciba.
                </Alert>
              )}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 3 }}>
                {unpackaged.length > 0 && token && (
                  <Button
                    variant="outlined"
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
                                    (Number(line.quantity) - Number(line.quantityPackaged)) * 10000,
                                  ) / 10000,
                                ),
                              })),
                            },
                          ],
                        });
                      })
                    }
                    sx={{ minHeight: 49 }}
                  >
                    Etiquetar lo pendiente en un paquete
                  </Button>
                )}
                {item.packages.length > 0 && (
                  <Button component={Link} href={labelsHref} variant="contained" color="primary" sx={{ minHeight: 49 }}>
                    Ver etiquetas →
                  </Button>
                )}
                {item.packages.length > 0 && !["received", "distributed", "cancelled"].includes(item.status) && (
                  <Button
                    disabled={busy}
                    variant="outlined"
                    onClick={() =>
                      void run(async () => {
                        await markContributionInTransit(token!, item.id);
                      })
                    }
                    sx={{ minHeight: 49 }}
                  >
                    Marcar en tránsito
                  </Button>
                )}
                <Button component={Link} href="/cuenta/donativos?tab=materiales" variant="outlined" sx={{ minHeight: 49 }}>
                  Volver a mis donativos →
                </Button>
              </Stack>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
}
