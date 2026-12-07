"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type {
  MaterialContributionSummary,
  MaterialPledgeSummary,
} from "@humanitarian-platform/shared";
import { useSessionProfile } from "../../../src/auth/useSessionProfile";
import { CORA_LOADING, CoraLoading } from "../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../src/platform/organisms/SiteHeader";
import {
  listMyMaterialContributions,
  listMyMaterialPledges,
} from "../../../src/materials/api";
import { pledgeStatusLabel, unitLabel } from "../../../src/materials/labels";
import { api } from "../api";

type Donation = {
  id: string;
  campaignId: string;
  campaign: string;
  organization: string;
  amount: string;
  status: string;
  hash: string | null;
  address: string;
  contractId: string;
  confirmedAt: string | null;
  createdAt: string;
  explorerUrl: string | null;
  ledger: string | null;
};
type Page = {
  items: Donation[];
  totalConfirmed: string;
  nextCursor: string | null;
};
const statusLabel: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  failed: "Fallido",
  refunded: "Devuelto",
};

const motionSx = {
  transition: "background-color 240ms ease, color 240ms ease, border-color 240ms ease",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
} as const;

function statusColor(status: string) {
  if (status === "confirmed" || status === "received" || status === "distributed") {
    return "secondary.main";
  }
  if (status === "failed" || status === "cancelled" || status === "refunded") {
    return "error.main";
  }
  return "secondary.main";
}

function RecordRow({
  title,
  amount,
  status,
  tone,
  detail,
}: {
  title: string;
  amount: string;
  status: string;
  tone: string;
  detail: ReactNode;
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.6fr) minmax(0, 0.7fr) minmax(0, 0.8fr) minmax(0, 0.9fr)" },
        gap: { xs: 0.5, md: 2 },
        alignItems: "center",
        bgcolor: "background.default",
        border: 1,
        borderColor: "divider",
        px: 2,
        py: 1.5,
        minWidth: 0,
      }}
    >
      <Typography sx={{ fontFamily: "var(--font-anton), Impact, sans-serif", fontSize: { xs: 20, md: 22 }, overflowWrap: "anywhere" }}>
        {title}
      </Typography>
      <Typography sx={{ fontWeight: 600 }}>{amount}</Typography>
      <Typography sx={{ fontWeight: 600, color: statusColor(tone) }}>{status}</Typography>
      <Box sx={{ minWidth: 0 }}>{detail}</Box>
    </Box>
  );
}

function DonationHistory({ token }: { token: string }) {
  const receiptId = useSearchParams().get("recibo");
  const [page, setPage] = useState<Page>();
  const [receipt, setReceipt] = useState<Donation>();
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    const query = receiptId
      ? api<Donation>(
          "me/donations/" + encodeURIComponent(receiptId) + "/receipt",
          token,
          undefined,
          abort.signal,
        ).then((value) => {
          if (!abort.signal.aborted) setReceipt(value);
        })
      : api<Page>("me/donations", token, undefined, abort.signal).then(
          (value) => {
            if (!abort.signal.aborted) setPage(value);
          },
        );
    void query.catch(() => {
      if (!abort.signal.aborted)
        setError("No se pudo consultar el recurso solicitado.");
    });
    return () => abort.abort();
  }, [token, receiptId, revision]);

  async function advance(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch {
      setError("No se pudo actualizar el historial.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {!error && (receiptId ? !receipt : !page) && (
        <CoraLoading message={CORA_LOADING.donations} />
      )}
      {receiptId && receipt?.id === receiptId && (
        <Box
          component="article"
          sx={{
            bgcolor: "background.default",
            border: 1,
            borderColor: "divider",
            p: { xs: 2, md: 4 },
            maxWidth: 720,
            "@media print": { border: "none", bgcolor: "#fff", color: "#191919" },
          }}
        >
          <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 40 } }}>
            COMPROBANTE
          </Typography>
          <Typography sx={{ mt: 1 }}>Stellar Testnet · Sin valor fiscal</Typography>
          <Typography sx={{ mt: 2, fontWeight: 600 }}>
            {receipt.campaign} · {receipt.organization}
          </Typography>
          <Typography sx={{ mt: 1, color: "secondary.main", fontFamily: "var(--font-anton), Impact, sans-serif", fontSize: 32 }}>
            {receipt.amount} USDC
          </Typography>
          <Typography sx={{ fontWeight: 600 }}>{statusLabel[receipt.status] ?? receipt.status}</Typography>
          <Stack component="dl" spacing={1} sx={{ mt: 2, m: 0 }}>
            <Typography component="div">
              Confirmación: {receipt.confirmedAt ? new Date(receipt.confirmedAt).toLocaleString("es-CR") : "Sin confirmación"}
            </Typography>
            <Typography component="div" sx={{ overflowWrap: "anywhere" }}>Donativo: {receipt.id}</Typography>
            <Typography component="div" sx={{ overflowWrap: "anywhere" }}>Billetera: {receipt.address}</Typography>
            <Typography component="div" sx={{ overflowWrap: "anywhere" }}>Escrow: {receipt.contractId}</Typography>
            <Typography component="div" sx={{ overflowWrap: "anywhere" }}>Transacción: {receipt.hash ?? "Sin hash"}</Typography>
          </Stack>
          {receipt.explorerUrl && (
            <Button href={receipt.explorerUrl} sx={{ ...motionSx, mt: 2, px: 0 }}>
              Ver en el explorador
            </Button>
          )}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 3, displayPrint: "none" }}>
            <Button variant="contained" color="primary" onClick={() => window.print()} sx={{ ...motionSx, minHeight: 49 }}>
              Imprimir
            </Button>
            <Button href="/cuenta/donativos?tab=dinero" variant="outlined" sx={{ ...motionSx, minHeight: 49 }}>
              Volver al historial
            </Button>
          </Stack>
        </Box>
      )}
      {!receiptId && page && (
        <>
          <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", px: { xs: 2, md: 3 }, py: 2.5, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2, alignItems: { sm: "center" } }}>
            <Typography sx={{ fontFamily: "var(--font-anton), Impact, sans-serif", fontSize: { xs: 36, md: 42 }, color: "secondary.main" }}>
              {page.totalConfirmed} USDC
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>Aportes confirmados</Typography>
          </Box>
          {!page.items.length && (
            <Box sx={{ border: 1, borderColor: "divider", p: { xs: 2, md: 4 } }}>
              <Typography variant="h3" component="p" sx={{ fontSize: 28 }}>
                SIN DONATIVOS
              </Typography>
              <Typography sx={{ mt: 1 }}>Todavía no hay donativos registrados.</Typography>
            </Box>
          )}
          {page.items.length > 0 && (
            <Stack spacing={0}>
              <Box
                sx={{
                  display: { xs: "none", md: "grid" },
                  gridTemplateColumns: "minmax(0, 1.6fr) minmax(0, 0.7fr) minmax(0, 0.8fr) minmax(0, 0.9fr)",
                  gap: 2,
                  bgcolor: "text.primary",
                  color: "background.paper",
                  px: 2,
                  py: 1.5,
                }}
              >
                <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Campaña</Typography>
                <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Aporte</Typography>
                <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Estado</Typography>
                <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Detalle</Typography>
              </Box>
              {page.items.map((item) => (
                <RecordRow
                  key={item.id}
                  title={item.campaign}
                  amount={`${item.amount} USDC`}
                  status={statusLabel[item.status] ?? item.status}
                  tone={item.status}
                  detail={
                    <Stack spacing={0.5} sx={{ alignItems: "flex-start" }}>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(item.confirmedAt ?? item.createdAt).toLocaleString("es-CR")}
                      </Typography>
                      {item.ledger && (
                        <Button href={"/cuenta/donativos?recibo=" + item.id} sx={{ ...motionSx, px: 0, minHeight: 36 }}>
                          Ver recibo →
                        </Button>
                      )}
                      {item.explorerUrl && (
                        <Button href={item.explorerUrl} sx={{ ...motionSx, px: 0, minHeight: 36 }}>
                          Transacción
                        </Button>
                      )}
                      {item.hash && item.status === "pending" && (
                        <Button
                          disabled={busy}
                          onClick={() =>
                            void advance(async () => {
                              await api(
                                "campaigns/" + item.campaignId + "/contributions",
                                token,
                                { donationId: item.id },
                              );
                              refresh((value) => value + 1);
                            })
                          }
                          sx={{ ...motionSx, px: 0, minHeight: 36 }}
                        >
                          Consultar confirmación
                        </Button>
                      )}
                    </Stack>
                  }
                />
              ))}
            </Stack>
          )}
          {page.nextCursor && (
            <Button
              disabled={busy}
              variant="outlined"
              onClick={() =>
                void advance(async () => {
                  const next = await api<Page>(
                    "me/donations?cursor=" + page.nextCursor,
                    token,
                  );
                  setPage({ ...next, items: [...page.items, ...next.items] });
                })
              }
              sx={{ ...motionSx, alignSelf: "flex-start", minHeight: 49 }}
            >
              Ver más
            </Button>
          )}
        </>
      )}
    </Stack>
  );
}

function MaterialHistory({ token }: { token: string }) {
  const [items, setItems] = useState<MaterialPledgeSummary[]>([]);
  const [contributions, setContributions] = useState<MaterialContributionSummary[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    let pending = 2;
    const mark = () => {
      pending -= 1;
      if (pending === 0 && !abort.signal.aborted) setLoaded(true);
    };
    void listMyMaterialPledges(token, abort.signal)
      .then((pledges) => {
        if (!abort.signal.aborted) setItems(pledges.items);
      })
      .catch(() => {
        if (!abort.signal.aborted)
          setError("No se pudieron cargar los aportes materiales.");
      })
      .finally(mark);
    void listMyMaterialContributions(token, abort.signal)
      .then((next) => {
        if (!abort.signal.aborted) setContributions(next.items);
      })
      .catch(() => {
        if (!abort.signal.aborted) setContributions([]);
      })
      .finally(mark);
    return () => abort.abort();
  }, [token]);

  const total = items.length + contributions.length;

  return (
    <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {!loaded && !error && <CoraLoading message={CORA_LOADING.donations} />}
      {loaded && (
      <>
      <Box sx={{ bgcolor: "background.default", border: 1, borderColor: "divider", px: { xs: 2, md: 3 }, py: 2.5 }}>
        <Typography sx={{ fontFamily: "var(--font-anton), Impact, sans-serif", fontSize: { xs: 36, md: 42 }, color: "secondary.main" }}>
          {total}
        </Typography>
        <Typography sx={{ fontWeight: 600 }}>Compromisos materiales</Typography>
      </Box>
      {total === 0 && (
        <Box sx={{ border: 1, borderColor: "divider", p: { xs: 2, md: 4 } }}>
          <Typography variant="h3" component="p" sx={{ fontSize: 28 }}>
            SIN MATERIALES
          </Typography>
          <Typography sx={{ mt: 1 }}>Todavía no hay compromisos materiales registrados.</Typography>
        </Box>
      )}
      {(contributions.length > 0 || items.length > 0) && (
        <Stack spacing={0}>
          <Box
            sx={{
              display: { xs: "none", md: "grid" },
              gridTemplateColumns: "minmax(0, 1.6fr) minmax(0, 0.7fr) minmax(0, 0.8fr) minmax(0, 0.9fr)",
              gap: 2,
              bgcolor: "text.primary",
              color: "background.paper",
              px: 2,
              py: 1.5,
            }}
          >
            <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Campaña</Typography>
            <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Aporte</Typography>
            <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Estado</Typography>
            <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Detalle</Typography>
          </Box>
          {contributions.map((item) => (
            <RecordRow
              key={item.id}
              title={item.campaignName}
              amount={`${item.itemCount} ítem(s)`}
              status={pledgeStatusLabel(item.status)}
              tone={item.status}
              detail={
                <Stack spacing={0.5} sx={{ alignItems: "flex-start" }}>
                  <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>{item.publicCode}</Typography>
                  <Button
                    component={Link}
                    href={"/cuenta/donativos/materiales/aportes/" + encodeURIComponent(item.id)}
                    sx={{ ...motionSx, px: 0, minHeight: 36 }}
                  >
                    Ver estado →
                  </Button>
                </Stack>
              }
            />
          ))}
          {items.map((item) => (
            <RecordRow
              key={item.id}
              title={item.campaignName}
              amount={`${item.quantityPledged} ${unitLabel(item.unit)}`}
              status={pledgeStatusLabel(item.status)}
              tone={item.status}
              detail={
                <Stack spacing={0.5} sx={{ alignItems: "flex-start" }}>
                  <Typography variant="body2">{item.itemLabel}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {new Date(item.createdAt).toLocaleString("es-CR")}
                  </Typography>
                  <Button
                    component={Link}
                    href={"/cuenta/donativos/materiales/" + encodeURIComponent(item.id)}
                    sx={{ ...motionSx, px: 0, minHeight: 36 }}
                  >
                    Ver estado →
                  </Button>
                </Stack>
              }
            />
          ))}
        </Stack>
      )}
      </>
      )}
    </Stack>
  );
}

export default function History() {
  const { ready, session, token } = useSessionProfile();
  const pathname = usePathname();
  const params = useSearchParams();
  const receiptId = params.get("recibo");
  const tab = receiptId || params.get("tab") !== "materiales" ? 0 : 1;
  const next = pathname + (params.toString() ? "?" + params.toString() : "");

  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <Box sx={{ displayPrint: "none" }}>
        <SiteHeader />
      </Box>
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Button component={Link} href="/cuenta" sx={{ ...motionSx, displayPrint: "none", px: 0, color: "text.primary", textTransform: "none" }}>
          ←  Volver a mi cuenta
        </Button>
        <Typography variant="h1" sx={{ mt: 2, fontSize: { xs: 40, sm: 52, md: 64 }, displayPrint: receiptId ? "none" : "block" }}>
          MIS DONATIVOS
        </Typography>
        <Typography sx={{ mt: 1, color: "text.secondary", displayPrint: "none" }}>
          Consultá el historial y el estado de tus aportes.
        </Typography>
        <Stack direction="row" spacing={3} sx={{ mt: 4, displayPrint: "none" }}>
          <Button
            component={Link}
            href="/cuenta/donativos?tab=dinero"
            sx={{
              ...motionSx,
              px: 0,
              minHeight: 44,
              color: tab === 0 ? "secondary.main" : "text.primary",
              borderBottom: tab === 0 ? 3 : 0,
              borderColor: "primary.main",
              borderRadius: 0,
            }}
          >
            Fondos
          </Button>
          <Button
            component={Link}
            href="/cuenta/donativos?tab=materiales"
            sx={{
              ...motionSx,
              px: 0,
              minHeight: 44,
              color: tab === 1 ? "secondary.main" : "text.primary",
              borderBottom: tab === 1 ? 3 : 0,
              borderColor: "primary.main",
              borderRadius: 0,
            }}
          >
            Materiales
          </Button>
        </Stack>
        <Box sx={{ mt: 3 }}>
          {!ready && <CoraLoading message={CORA_LOADING.donations} />}
          {ready && !session && (
            <Button
              component={Link}
              href={"/cuenta?next=" + encodeURIComponent(next)}
              variant="contained"
              color="primary"
              sx={{ ...motionSx, minHeight: 49 }}
            >
              Entrar en Mi cuenta
            </Button>
          )}
          {token && session && tab === 0 && (
            <DonationHistory key={session.user.id} token={token} />
          )}
          {token && session && tab === 1 && (
            <MaterialHistory key={session.user.id + "-mat"} token={token} />
          )}
        </Box>
      </Box>
    </Box>
  );
}
