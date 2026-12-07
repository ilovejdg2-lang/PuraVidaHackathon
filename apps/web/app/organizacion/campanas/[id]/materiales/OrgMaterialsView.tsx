"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type {
  CampaignNeedPublic,
  MaterialCodeLookup,
  MaterialPledgeSummary,
} from "@humanitarian-platform/shared";
import { getCampaign } from "../../../../../src/campaigns/api";
import { CORA_LOADING, CoraLoading } from "../../../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../../../src/platform/organisms/SiteHeader";
import { useSessionProfile } from "../../../../../src/auth/useSessionProfile";
import {
  createMaterialDistribution,
  listCampaignNeeds,
  listOrgMaterialPledges,
  lookupMaterialCode,
  receiveMaterialPackage,
  receiveMaterialPledge,
  rejectMaterialRemainder,
} from "../../../../../src/materials/api";
import {
  pledgeStatusLabel,
  unitLabel,
} from "../../../../../src/materials/labels";

type OrgPledge = MaterialPledgeSummary & {
  contactName?: string | null;
  contactPhone?: string | null;
  contactNote?: string | null;
};

export default function OrgMaterialsView({
  campaignId,
}: {
  campaignId: string;
}) {
  const { ready, session, token } = useSessionProfile();
  const pathname = usePathname();
  const [campaignName, setCampaignName] = useState("");
  const [items, setItems] = useState<OrgPledge[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [acceptQty, setAcceptQty] = useState<Record<string, string>>({});
  const [code, setCode] = useState("");
  const [lookup, setLookup] = useState<MaterialCodeLookup | null>(null);
  const [needs, setNeeds] = useState<CampaignNeedPublic[]>([]);
  const [distributeNeed, setDistributeNeed] = useState("");
  const [distributeQty, setDistributeQty] = useState("");

  async function reload(auth: string) {
    const data = await listOrgMaterialPledges(auth, campaignId);
    setItems(data.items);
  }

  useEffect(() => {
    const abort = new AbortController();
    void getCampaign(campaignId, abort.signal)
      .then((campaign) => {
        if (!abort.signal.aborted) setCampaignName(campaign.name);
      })
      .catch((cause: unknown) => {
        if (!abort.signal.aborted) console.warn("[materiales]", cause);
      });
    return () => abort.abort();
  }, [campaignId]);

  useEffect(() => {
    const abort = new AbortController();
    void listCampaignNeeds(campaignId, abort.signal)
      .then((rows) => {
        if (abort.signal.aborted) return;
        const materials = rows.filter((need) => need.kind === "material");
        setNeeds(materials);
        if (materials[0]) setDistributeNeed(materials[0].id);
      })
      .catch(() => {
        /* la recepción por código no depende del listado */
      });
    return () => abort.abort();
  }, [campaignId]);

  useEffect(() => {
    if (!token) return;
    const abort = new AbortController();
    void listOrgMaterialPledges(token, campaignId, abort.signal)
      .then((data) => {
        if (!abort.signal.aborted) setItems(data.items);
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudieron cargar los compromisos",
        );
      });
    return () => abort.abort();
  }, [token, campaignId]);

  async function run(action: () => Promise<unknown>) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      await action();
      await reload(token);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Acción no completada");
    } finally {
      setBusy(false);
    }
  }

  const panel = {
    bgcolor: "background.default",
    border: 1,
    borderColor: "divider",
    p: { xs: 2, md: 3 },
    minWidth: 0,
  } as const;

  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Stack spacing={2.5}>
          <Box>
            <Typography sx={{ color: "secondary.main", fontWeight: 600, fontSize: 13, letterSpacing: 0.6 }}>
              ORGANIZACIÓN
            </Typography>
            <Typography variant="h1" sx={{ mt: 1, fontSize: { xs: 36, sm: 48, md: 56 } }}>
              GESTIÓN DE MATERIALES
            </Typography>
            {campaignName ? (
              <Typography sx={{ mt: 1, color: "text.secondary" }}>{campaignName}</Typography>
            ) : null}
          </Box>
          <Alert severity="info">
            El donante puede traer el <strong>QR impreso</strong> o solo el{" "}
            <strong>número escrito a mano</strong> (ej. PK-2P5W-HYEL). Escaneá
            o tipeá ese código acá. Consultar no confirma la recepción: después
            revisá el contenido y pulsá confirmar.
          </Alert>
          {token && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", lg: "repeat(3, minmax(0, 1fr))" },
                gap: 2,
                alignItems: "start",
              }}
            >
            <Box sx={panel}>
              <Typography variant="h3" component="h2" sx={{ fontSize: { xs: 20, md: 23 }, mb: 1.5 }}>
                BUSCAR POR CÓDIGO
              </Typography>
              <Stack
                component="form"
                spacing={1}
                onSubmit={(event) => {
                  event.preventDefault();
                  void run(async () => {
                    const found = await lookupMaterialCode(code.trim());
                    setLookup(found);
                  });
                }}
              >
                <TextField
                  label="Número del paquete (o del aporte)"
                  helperText="Si tenés el QR, escribí el mismo código que aparece debajo del dibujo."
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                  placeholder="PK-····-····"
                  slotProps={{
                    htmlInput: {
                      autoCapitalize: "characters",
                      spellCheck: false,
                    },
                  }}
                />
                <Button type="submit" variant="outlined" disabled={busy || !code.trim()}>
                  Consultar código
                </Button>
              </Stack>
              {lookup && (
                <Stack spacing={1} sx={{ mt: 2 }}>
                  <Typography>
                    {lookup.campaignName} · {lookup.publicCode} ·{" "}
                    {pledgeStatusLabel(lookup.status)}
                    {lookup.demo ? " · ilustrativo" : ""}
                  </Typography>
                  {lookup.lines.map((line) => (
                    <Typography key={line.itemLabel + line.quantity} variant="body2">
                      {line.itemLabel}: {line.quantity} {unitLabel(line.unit)} ·
                      aceptado {line.quantityAccepted}
                    </Typography>
                  ))}
                  {lookup.kind === "package" && (
                    <Button
                      variant="contained"
                      disabled={busy}
                      onClick={() =>
                        void run(async () => {
                          await receiveMaterialPackage(token!, {
                            publicCode: lookup.publicCode,
                          });
                          setLookup(await lookupMaterialCode(lookup.publicCode));
                        })
                      }
                    >
                      Confirmar recepción del paquete
                    </Button>
                  )}
                </Stack>
              )}
            </Box>
            <Box sx={panel}>
              <Typography variant="h3" component="h2" sx={{ fontSize: { xs: 20, md: 23 }, mb: 1.5 }}>
                COMPROMISOS RECIBIDOS
              </Typography>
              {items.length === 0 && (
                <Typography color="text.secondary">No hay compromisos materiales en esta campaña.</Typography>
              )}
              {items.map((item) => (
                <Box key={item.id} sx={{ borderTop: 1, borderColor: "divider", pt: 1.5, mt: 1.5 }}>
                  <Typography sx={{ fontWeight: 600 }}>
                    {item.itemLabel} · {pledgeStatusLabel(item.status)}
                  </Typography>
                  <Typography variant="body2">
                    Comprometido: {item.quantityPledged} {unitLabel(item.unit)} ·
                    Aceptado: {item.quantityReceivedAccepted} · Cancelado:{" "}
                    {item.quantityCancelled} · Pendiente: {item.pendingToReceive}
                  </Typography>
                  {(item.contactName || item.contactPhone) && (
                    <Typography variant="body2" color="text.secondary">
                      Contacto: {item.contactName ?? "Sin nombre"} ·{" "}
                      {item.contactPhone ?? "Sin teléfono"}
                      {item.contactNote ? ` · ${item.contactNote}` : ""}
                    </Typography>
                  )}
                  {!["cancelled", "received"].includes(item.status) && (
                    <Stack spacing={1} sx={{ mt: 1.5 }}>
                      <TextField
                        size="small"
                        label="Cantidad a aceptar"
                        value={acceptQty[item.id] ?? ""}
                        onChange={(e) =>
                          setAcceptQty((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        fullWidth
                      />
                      <Button
                        disabled={busy || !acceptQty[item.id]}
                        variant="contained"
                        onClick={() =>
                          void run(() =>
                            receiveMaterialPledge(token!, item.id, {
                              acceptQuantity: acceptQty[item.id],
                              cancelRemainder: false,
                            }),
                          )
                        }
                      >
                        Recibir parcial
                      </Button>
                      <Button
                        disabled={busy || !acceptQty[item.id]}
                        variant="outlined"
                        onClick={() =>
                          void run(() =>
                            receiveMaterialPledge(token!, item.id, {
                              acceptQuantity: acceptQty[item.id],
                              cancelRemainder: true,
                            }),
                          )
                        }
                      >
                        Recibir y cerrar remanente
                      </Button>
                      <Button
                        disabled={busy}
                        color="warning"
                        onClick={() =>
                          void run(() =>
                            rejectMaterialRemainder(
                              token!,
                              item.id,
                              "Remanente rechazado por la organización",
                            ),
                          )
                        }
                      >
                        Rechazar remanente
                      </Button>
                    </Stack>
                  )}
                  <Button
                    component={Link}
                    href={"/cuenta/donativos/materiales/" + encodeURIComponent(item.id)}
                    size="small"
                    sx={{ mt: 1 }}
                  >
                    Ver historial
                  </Button>
                </Box>
              ))}
            </Box>
            <Box sx={panel}>
              <Typography variant="h3" component="h2" sx={{ fontSize: { xs: 20, md: 23 }, mb: 1.5 }}>
                REGISTRAR DISTRIBUCIÓN
              </Typography>
              {needs.length === 0 ? (
                <Typography color="text.secondary">
                  Esta campaña no tiene necesidades materiales para distribuir.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  <FormControl fullWidth>
                    <InputLabel id="distribute-need">Necesidad</InputLabel>
                    <Select
                      labelId="distribute-need"
                      label="Necesidad"
                      value={distributeNeed}
                      onChange={(event) => setDistributeNeed(event.target.value)}
                    >
                      {needs.map((need) => (
                        <MenuItem key={need.id} value={need.id}>
                          {need.itemLabel ?? need.title} · distribuido{" "}
                          {need.coverage?.distributed ?? "0"}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    label="Cantidad"
                    value={distributeQty}
                    onChange={(event) => setDistributeQty(event.target.value)}
                  />
                  <Button
                    variant="outlined"
                    disabled={busy || !distributeNeed || !distributeQty}
                    onClick={() =>
                      void run(async () => {
                        await createMaterialDistribution(token!, campaignId, {
                          needId: distributeNeed,
                          quantity: distributeQty.trim(),
                        });
                        setDistributeQty("");
                        const rows = await listCampaignNeeds(campaignId);
                        setNeeds(rows.filter((need) => need.kind === "material"));
                      })
                    }
                  >
                    Registrar distribución
                  </Button>
                </Stack>
              )}
            </Box>
            </Box>
          )}
          {!ready && <CoraLoading message={CORA_LOADING.info} />}
          {ready && !session && (
            <Button component={Link} href={"/cuenta?next=" + encodeURIComponent(pathname)} variant="contained" sx={{ minHeight: 49, alignSelf: "flex-start" }}>
              Entrar en Mi cuenta
            </Button>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <Button component={Link} href="/organizacion/campanas" variant="outlined" sx={{ minHeight: 49 }}>
              Volver a mis campañas →
            </Button>
            <Button component={Link} href={"/campanas/" + campaignId} variant="contained" color="primary" sx={{ minHeight: 49 }}>
              Abrir campaña pública →
            </Button>
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}
