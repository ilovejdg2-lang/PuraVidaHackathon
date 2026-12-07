"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MaterialPledgeDetail } from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../../../src/platform/organisms/SiteHeader";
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
  const pathname = usePathname();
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
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Typography sx={{ color: "secondary.main", fontWeight: 600, fontSize: 13, letterSpacing: 0.6 }}>
          MI CUENTA
        </Typography>
        <Typography variant="h1" sx={{ mt: 1, fontSize: { xs: 36, sm: 48, md: 56 }, overflowWrap: "anywhere" }}>
          SEGUIMIENTO DE MATERIALES
        </Typography>
        {pledge && (
          <Typography sx={{ mt: 1, color: "text.secondary", fontSize: 17 }}>
            {pledge.campaignName} · {pledge.itemLabel}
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
          {pledge && (
            <>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1fr)" },
                  gap: 2,
                  alignItems: "start",
                }}
              >
                <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", p: { xs: 2, md: 3 }, minWidth: 0 }}>
                  <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>RESUMEN</Typography>
                  <Stack component="dl" spacing={1.5} sx={{ mt: 2, m: 0 }}>
                    <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2, borderTop: 1, borderColor: "divider", pt: 1.5 }}>
                      <Typography component="dt" sx={{ fontWeight: 600 }}>Organización</Typography>
                      <Typography component="dd" sx={{ m: 0, color: "secondary.main", textAlign: "right" }}>{pledge.organizationName}</Typography>
                    </Stack>
                    <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2, borderTop: 1, borderColor: "divider", pt: 1.5 }}>
                      <Typography component="dt" sx={{ fontWeight: 600 }}>Cantidad comprometida</Typography>
                      <Typography component="dd" sx={{ m: 0, color: "secondary.main", textAlign: "right" }}>
                        {pledge.quantityPledged} {unitLabel(pledge.unit)}
                      </Typography>
                    </Stack>
                    <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2, borderTop: 1, borderColor: "divider", pt: 1.5 }}>
                      <Typography component="dt" sx={{ fontWeight: 600 }}>Estado</Typography>
                      <Typography component="dd" sx={{ m: 0, color: "secondary.main", textAlign: "right" }}>{pledgeStatusLabel(pledge.status)}</Typography>
                    </Stack>
                    <Typography component="div" variant="body2" color="text.secondary">
                      Aceptado: {pledge.quantityReceivedAccepted} · Cancelado: {pledge.quantityCancelled} · Pendiente de recibir: {pledge.pendingToReceive}
                    </Typography>
                  </Stack>
                  {pledge.instructions && <Alert severity="info" sx={{ mt: 2 }}>{pledge.instructions}</Alert>}
                </Box>
                <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", p: { xs: 2, md: 3 }, minWidth: 0 }}>
                  <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>HISTORIAL</Typography>
                  {pledge.events.length === 0 && (
                    <Typography sx={{ mt: 2, color: "text.secondary" }}>Todavía no hay eventos.</Typography>
                  )}
                  <Stack component="ol" spacing={1.5} sx={{ mt: 2, pl: 2.5, m: 0 }}>
                    {pledge.events.map((event) => (
                      <Typography component="li" key={event.id}>
                        {new Date(event.occurredAt).toLocaleString("es-CR")} ·{" "}
                        {event.fromStatus ? `${pledgeStatusLabel(event.fromStatus)} → ` : ""}
                        {pledgeStatusLabel(event.toStatus)}
                        {event.quantityDelta ? ` · Δ ${event.quantityDelta}` : ""}
                        {event.note ? ` · ${event.note}` : ""}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              </Box>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 3 }}>
                {["registered", "pending_delivery"].includes(pledge.status) && token && (
                  <Button
                    disabled={busy}
                    variant="outlined"
                    onClick={() => void run(() => markMaterialInTransit(token, pledge.id))}
                    sx={{ minHeight: 49 }}
                  >
                    Marcar en tránsito
                  </Button>
                )}
                {["registered", "pending_delivery", "in_transit"].includes(pledge.status) && token && (
                  <Button
                    disabled={busy}
                    color="warning"
                    onClick={() => void run(() => cancelMaterialPledge(token, pledge.id))}
                    sx={{ minHeight: 49 }}
                  >
                    Cancelar compromiso
                  </Button>
                )}
                <Button component={Link} href="/cuenta/donativos?tab=materiales" variant="contained" color="primary" sx={{ minHeight: 49 }}>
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
