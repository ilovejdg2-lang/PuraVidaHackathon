"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Container,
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
import { SiteHeader } from "../../../../src/components/SiteHeader";
import { useSessionProfile } from "../../../../src/auth/useSessionProfile";
import { CampaignApiError, getCampaign } from "../../../../src/campaigns/api";
import {
  createMaterialContribution,
  listMaterialPoints,
} from "../../../../src/materials/api";
import { unitLabel } from "../../../../src/materials/labels";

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

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Stack spacing={2}>
          <Typography variant="h4" component="h1">
            Aportar materiales
          </Typography>
          <Typography color="text.secondary">{campaignName}</Typography>
          <Alert severity="info">
            Podés comprometer varios ítems en un solo aporte. La cantidad se
            reserva hasta que la organización confirma la recepción en el punto.
            No hay rastreo GPS.
          </Alert>
          {error && <Alert severity="error">{error}</Alert>}
          {receipt ? (
            <Stack spacing={2}>
              <Alert severity="success">
                Aporte registrado. Código público: {receipt.publicCode}
              </Alert>
              <Button
                component={Link}
                href={
                  "/cuenta/donativos/materiales/aportes/" +
                  encodeURIComponent(receipt.id)
                }
                variant="contained"
              >
                Ver seguimiento
              </Button>
              <Button
                component={Link}
                href={
                  "/cuenta/donativos/materiales/aportes/" +
                  encodeURIComponent(receipt.id) +
                  "/etiquetas"
                }
              >
                Preparar etiquetas
              </Button>
              <Button component={Link} href={"/campanas/" + campaignId}>
                Volver a la campaña
              </Button>
            </Stack>
          ) : (
            <>
              {!ready && <Typography>Consultando sesión…</Typography>}
              {ready && !session && (
                <Button component={Link} href="/cuenta" variant="contained">
                  Entrar en Mi cuenta
                </Button>
              )}
              {session && token && (
                <Stack
                  spacing={2}
                  component="form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                  }}
                >
                  {drafts.map((draft) => {
                    const need = needs.find((item) => item.id === draft.needId);
                    if (!need) return null;
                    const unit = unitLabel(need.unit);
                    return (
                      <Box
                        key={draft.needId}
                        sx={{ border: 1, borderColor: "divider", borderRadius: 1, p: 2 }}
                      >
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
                          <Stack spacing={1} sx={{ mt: 1 }}>
                            <TextField
                              label={`Cantidad (${unit})`}
                              value={draft.quantity}
                              onChange={(event) =>
                                patch(draft.needId, { quantity: event.target.value })
                              }
                              required
                              slotProps={{ htmlInput: { inputMode: "decimal" } }}
                            />
                            <TextField
                              label="Características"
                              value={draft.characteristics}
                              onChange={(event) =>
                                patch(draft.needId, {
                                  characteristics: event.target.value,
                                })
                              }
                              helperText="Marca, estado o tamaño."
                            />
                          </Stack>
                        )}
                      </Box>
                    );
                  })}
                  {points.length > 0 && (
                    <FormControl fullWidth>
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
                  {points.find((point) => point.id === pointId)?.address && (
                    <Typography variant="body2" color="text.secondary">
                      {points.find((point) => point.id === pointId)?.address}
                      {points.find((point) => point.id === pointId)?.demo
                        ? " · Dato ilustrativo."
                        : ""}
                    </Typography>
                  )}
                  <TextField
                    label="Nombre de contacto"
                    value={contactName}
                    onChange={(event) => setContactName(event.target.value)}
                  />
                  <TextField
                    label="Teléfono de contacto"
                    value={contactPhone}
                    onChange={(event) => setContactPhone(event.target.value)}
                  />
                  <TextField
                    label="Nota de entrega"
                    value={contactNote}
                    onChange={(event) => setContactNote(event.target.value)}
                    multiline
                    minRows={2}
                  />
                  <Button type="submit" variant="contained" disabled={busy} sx={{ minHeight: 44 }}>
                    Confirmar aporte
                  </Button>
                  <Button component={Link} href={"/campanas/" + campaignId}>
                    Cancelar
                  </Button>
                </Stack>
              )}
            </>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
