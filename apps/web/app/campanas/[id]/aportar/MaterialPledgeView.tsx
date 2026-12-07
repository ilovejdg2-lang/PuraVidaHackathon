"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Link from "next/link";
import type {
  CampaignNeedPublic,
  MaterialPointPublic,
} from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../../src/platform/organisms/SiteHeader";
import { useSessionProfile } from "../../../../src/auth/useSessionProfile";
import { CampaignApiError, getCampaign } from "../../../../src/campaigns/api";
import {
  createMaterialContribution,
  listMaterialPoints,
} from "../../../../src/materials/api";
import { unitLabel } from "../../../../src/materials/labels";

const motionSx = {
  transition: "background-color 240ms ease, color 240ms ease, border-color 240ms ease",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
} as const;
const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 0,
    bgcolor: "background.paper",
    "& fieldset": { borderRadius: 0, borderColor: "divider" },
    "&:hover fieldset": { borderColor: "text.primary" },
    "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1 },
  },
} as const;

type Draft = {
  needId: string;
  selected: boolean;
  quantity: string;
  characteristics: string;
};

export default function MaterialPledgeView({
  campaignId,
}: {
  campaignId: string;
}) {
  const { ready, session, token } = useSessionProfile();
  const [campaignName, setCampaignName] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [needs, setNeeds] = useState<CampaignNeedPublic[]>([]);
  const [points, setPoints] = useState<MaterialPointPublic[]>([]);
  const [pointId, setPointId] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; publicCode: string } | null>(
    null,
  );
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Defer setState to avoid react-hooks/set-state-in-effect cascade renders.
    queueMicrotask(() => setMounted(true));
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    void Promise.all([
      getCampaign(campaignId, abort.signal),
      listMaterialPoints(campaignId, abort.signal).catch(() => []),
    ])
      .then(([campaign, pointRows]) => {
        if (abort.signal.aborted) return;
        setCampaignName(campaign.name);
        const materials = campaign.needs.filter(
          (need) => need.kind === "material" && need.status === "active",
        );
        setNeeds(materials);
        setDrafts(
          materials.map((need) => ({
            needId: need.id,
            selected: false,
            quantity: "",
            characteristics: "",
          })),
        );
        setPoints(pointRows);
        const dropoff = pointRows.find((point) => point.kind === "dropoff");
        if (dropoff) setPointId(dropoff.id);
        else if (pointRows[0]) setPointId(pointRows[0].id);
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setError(
          cause instanceof CampaignApiError
            ? cause.message
            : "No se pudo cargar la campaña",
        );
      });
    return () => abort.abort();
  }, [campaignId]);

  function patch(needId: string, partial: Partial<Draft>) {
    setDrafts((current) =>
      current.map((draft) =>
        draft.needId === needId ? { ...draft, ...partial } : draft,
      ),
    );
  }

  async function submit() {
    if (!token) {
      setError("Iniciá sesión para registrar un aporte material.");
      return;
    }
    const lines = drafts
      .filter((draft) => draft.selected && draft.quantity.trim())
      .map((draft) => ({
        needId: draft.needId,
        quantity: draft.quantity.trim(),
        characteristics: draft.characteristics.trim() || undefined,
      }));
    if (!lines.length) {
      setError("Elegí al menos un ítem y su cantidad.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const contribution = await createMaterialContribution(token, {
        campaignId,
        pointId: pointId || undefined,
        lines,
        contactName: contactName.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        contactNote: contactNote.trim() || undefined,
        idempotencyKey,
      });
      setReceipt({ id: contribution.id, publicCode: contribution.publicCode });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo registrar el aporte",
      );
    } finally {
      setBusy(false);
    }
  }

  const selectedLines = drafts.filter((draft) => draft.selected && draft.quantity.trim());
  const selectedPoint = points.find((point) => point.id === pointId);

  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Typography sx={{ fontSize: 13, letterSpacing: 1.2 }}>CAMPAÑAS</Typography>
        <Typography variant="h1" sx={{ mt: 1, fontSize: { xs: 40, sm: 52, md: 64 }, overflowWrap: "anywhere" }}>
          APORTAR MATERIALES
        </Typography>
        {campaignName && <Typography sx={{ mt: 1, fontSize: 18 }}>{campaignName}</Typography>}
        <Alert severity="info" sx={{ mt: 3 }}>
          Podés comprometer varios ítems en un solo aporte. La cantidad se
          reserva hasta que la organización confirma la recepción en el punto.
          No hay rastreo GPS.
        </Alert>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        {receipt ? (
          <Box sx={{ mt: 4, bgcolor: "background.default", p: { xs: 2, md: 4 }, maxWidth: 720 }}>
            <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 40 } }}>
              COMPROMISO REGISTRADO
            </Typography>
            <Typography sx={{ mt: 2, fontSize: 18 }}>
              Código público: {receipt.publicCode}
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 3 }}>
              <Button
                component={Link}
                href={"/cuenta/donativos/materiales/aportes/" + encodeURIComponent(receipt.id)}
                variant="contained"
                color="primary"
                sx={{ ...motionSx, minHeight: 49 }}
              >
                Ver seguimiento
              </Button>
              <Button
                component={Link}
                href={"/cuenta/donativos/materiales/aportes/" + encodeURIComponent(receipt.id) + "/etiquetas"}
                variant="outlined"
                sx={{ ...motionSx, minHeight: 49 }}
              >
                Preparar etiquetas
              </Button>
              <Button component={Link} href={"/campanas/" + campaignId} sx={{ ...motionSx, minHeight: 49 }}>
                Volver a la campaña  →
              </Button>
            </Stack>
          </Box>
        ) : (
          <>
            {(!mounted || !ready) && <CoraLoading message={CORA_LOADING.info} sx={{ mt: 3 }} />}
            {mounted && ready && !session && (
              <Button component={Link} href="/cuenta" variant="contained" color="primary" sx={{ ...motionSx, mt: 3, minHeight: 49 }}>
                Entrar en Mi cuenta
              </Button>
            )}
            {campaignName && needs.length === 0 && !error && (
              <Alert severity="info" sx={{ mt: 3 }}>
                Esta campaña no tiene materiales activos para comprometer.
              </Alert>
            )}
            {mounted && session && token && (
              <Stack
                spacing={3}
                component="form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
                sx={{ mt: 4 }}
              >
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1fr)" },
                    gap: { xs: 2, lg: 3 },
                    alignItems: "start",
                  }}
                >
                  <Box sx={{ bgcolor: "background.default", p: { xs: 2, md: 3 }, minWidth: 0 }}>
                    <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>
                      RECURSOS SOLICITADOS
                    </Typography>
                    <Stack spacing={2} sx={{ mt: 2 }}>
                      {drafts.map((draft) => {
                        const need = needs.find((item) => item.id === draft.needId);
                        if (!need) return null;
                        const unit = unitLabel(need.unit);
                        return (
                          <Box key={draft.needId} sx={{ borderTop: 1, borderColor: "divider", pt: 2 }}>
                            <FormControlLabel
                              control={
                                <Checkbox
                                  checked={draft.selected}
                                  onChange={(event) =>
                                    patch(draft.needId, { selected: event.target.checked })
                                  }
                                />
                              }
                              label={need.itemLabel ?? need.title}
                            />
                            <Typography variant="body2" color="text.secondary">
                              Disponibles: {need.coverage?.remainingForNew ?? need.quantityRequested}{" "}
                              {unit}
                            </Typography>
                            {draft.selected && (
                              <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                                <TextField
                                  label={`Cantidad (${unit})`}
                                  value={draft.quantity}
                                  onChange={(event) =>
                                    patch(draft.needId, { quantity: event.target.value })
                                  }
                                  required
                                  fullWidth
                                  sx={fieldSx}
                                  slotProps={{ htmlInput: { inputMode: "decimal" } }}
                                />
                                <TextField
                                  label="Características"
                                  value={draft.characteristics}
                                  onChange={(event) =>
                                    patch(draft.needId, { characteristics: event.target.value })
                                  }
                                  helperText="Marca, estado o tamaño."
                                  fullWidth
                                  sx={fieldSx}
                                />
                              </Stack>
                            )}
                          </Box>
                        );
                      })}
                    </Stack>
                  </Box>
                  <Box sx={{ bgcolor: "background.default", p: { xs: 2, md: 3 }, minWidth: 0 }}>
                    <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>
                      PUNTO DE RECEPCIÓN
                    </Typography>
                    <Stack spacing={2} sx={{ mt: 2 }}>
                      {points.length > 0 && (
                        <FormControl fullWidth sx={fieldSx}>
                          <InputLabel id="point-label">Punto</InputLabel>
                          <Select
                            labelId="point-label"
                            label="Punto"
                            value={pointId}
                            onChange={(event) => setPointId(event.target.value)}
                          >
                            {points.map((point) => (
                              <MenuItem key={point.id} value={point.id}>
                                {point.kind === "purchase" ? "Compra · " : "Entrega · "}
                                {point.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                      {selectedPoint?.address && (
                        <Typography variant="body2" color="text.secondary">
                          {selectedPoint.address}
                          {selectedPoint.demo ? " · Dato ilustrativo." : ""}
                        </Typography>
                      )}
                      <TextField
                        label="Nombre de contacto"
                        value={contactName}
                        onChange={(event) => setContactName(event.target.value)}
                        fullWidth
                        sx={fieldSx}
                      />
                      <TextField
                        label="Teléfono de contacto"
                        value={contactPhone}
                        onChange={(event) => setContactPhone(event.target.value)}
                        fullWidth
                        sx={fieldSx}
                      />
                      <TextField
                        label="Nota de entrega"
                        value={contactNote}
                        onChange={(event) => setContactNote(event.target.value)}
                        multiline
                        minRows={3}
                        fullWidth
                        sx={fieldSx}
                      />
                    </Stack>
                  </Box>
                </Box>
                {selectedLines.length > 0 && (
                  <Box sx={{ border: 1, borderColor: "divider", p: { xs: 2, md: 3 } }}>
                    <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>
                      RESUMEN DEL COMPROMISO
                    </Typography>
                    <Stack component="ul" spacing={0.5} sx={{ mt: 1.5, pl: 2.5, m: 0 }}>
                      {selectedLines.map((draft) => {
                        const need = needs.find((item) => item.id === draft.needId);
                        const unit = need ? unitLabel(need.unit) : "";
                        return (
                          <Typography key={draft.needId} component="li">
                            {need?.itemLabel ?? need?.title ?? "Ítem"} · {draft.quantity} {unit}
                          </Typography>
                        );
                      })}
                    </Stack>
                    {selectedPoint && (
                      <Typography sx={{ mt: 1 }}>Punto: {selectedPoint.name}</Typography>
                    )}
                  </Box>
                )}
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  <Button type="submit" variant="contained" color="primary" disabled={busy} sx={{ ...motionSx, minHeight: 49 }}>
                    {busy ? "Registrando…" : "Registrar compromiso  →"}
                  </Button>
                  <Button component={Link} href={"/campanas/" + campaignId} variant="outlined" sx={{ ...motionSx, minHeight: 49 }}>
                    Volver a la campaña  →
                  </Button>
                </Stack>
              </Stack>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
