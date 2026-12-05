"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import type { MaterialPledgeDetail } from "@humanitarian-platform/shared";
import { SiteHeader } from "../../../../../src/components/SiteHeader";
import { useSessionProfile } from "../../../../../src/auth/useSessionProfile";
import {
  cancelMaterialPledge,
  getMyMaterialPledge,
  markMaterialInTransit,
} from "../../../../../src/materials/api";
import {
  pledgeStatusLabel,
  unitLabel,
} from "../../../../../src/materials/labels";

export default function MaterialTrackingView({
  pledgeId,
}: {
  pledgeId: string;
}) {
  const { ready, session, token } = useSessionProfile();
  const [pledge, setPledge] = useState<MaterialPledgeDetail | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    const abort = new AbortController();
    void getMyMaterialPledge(token, pledgeId, abort.signal)
      .then((data) => {
        if (!abort.signal.aborted) setPledge(data);
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setError(
          cause instanceof Error ? cause.message : "No se pudo cargar el compromiso",
        );
      });
    return () => abort.abort();
  }, [token, pledgeId]);

  async function run(action: () => Promise<MaterialPledgeDetail>) {
    setBusy(true);
    setError("");
    try {
      setPledge(await action());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Acción no completada");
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
            Seguimiento material
          </Typography>
          {!ready && <Typography>Consultando sesión…</Typography>}
          {ready && !session && (
            <Button component={Link} href="/cuenta" variant="contained">
              Entrar en Mi cuenta
            </Button>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          {pledge && (
            <>
              <Typography>
                {pledge.campaignName} · {pledge.organizationName}
              </Typography>
              <Typography>
                {pledge.itemLabel}: {pledge.quantityPledged}{" "}
                {unitLabel(pledge.unit)} · {pledgeStatusLabel(pledge.status)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Aceptado: {pledge.quantityReceivedAccepted} · Cancelado:{" "}
                {pledge.quantityCancelled} · Pendiente de recibir:{" "}
                {pledge.pendingToReceive}
              </Typography>
              {pledge.instructions && (
                <Alert severity="info">{pledge.instructions}</Alert>
              )}
              <Typography variant="h6" component="h2">
                Historial de eventos
              </Typography>
              <Stack component="ol" spacing={1.5} sx={{ pl: 3, m: 0 }}>
                {pledge.events.map((event) => (
                  <li key={event.id}>
                    <Typography>
                      {new Date(event.occurredAt).toLocaleString("es-CR")} ·{" "}
                      {event.fromStatus
                        ? `${pledgeStatusLabel(event.fromStatus)} → `
                        : ""}
                      {pledgeStatusLabel(event.toStatus)}
                      {event.quantityDelta
                        ? ` · Δ ${event.quantityDelta}`
                        : ""}
                    </Typography>
                    {event.note && (
                      <Typography variant="body2" color="text.secondary">
                        {event.note}
                      </Typography>
                    )}
                  </li>
                ))}
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                {["registered", "pending_delivery"].includes(pledge.status) &&
                  token && (
                    <Button
                      disabled={busy}
                      variant="outlined"
                      onClick={() =>
                        void run(() => markMaterialInTransit(token, pledge.id))
                      }
                    >
                      Marcar en tránsito
                    </Button>
                  )}
                {["registered", "pending_delivery", "in_transit"].includes(
                  pledge.status,
                ) &&
                  token && (
                    <Button
                      disabled={busy}
                      color="warning"
                      onClick={() =>
                        void run(() => cancelMaterialPledge(token, pledge.id))
                      }
                    >
                      Cancelar compromiso
                    </Button>
                  )}
                <Button component={Link} href="/cuenta/donativos?tab=materiales">
                  Volver a mis aportes
                </Button>
              </Stack>
            </>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
