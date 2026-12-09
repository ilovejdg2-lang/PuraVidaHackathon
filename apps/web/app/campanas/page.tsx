"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import Link from "next/link";
import type { CampaignSummary } from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../src/platform/organisms/SiteHeader";
import { statusLabel } from "../../src/campaigns/labels";
import {
  CampaignApiError,
  listCampaigns,
  type CampaignListResponse,
} from "../../src/campaigns/api";
import { analytics } from "../../src/lib/analytics";

type LoadState =
  | { status: "loading"; key: string }
  | { status: "error"; key: string; message: string }
  | { status: "ok"; key: string; data: CampaignListResponse };

const CARD_BANDS = ["primary.main", "#DEDACB", "#E5CFBE"] as const;

const motionSx = {
  transition: "background-color 240ms ease, color 240ms ease, border-color 240ms ease",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
} as const;

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 0,
    height: 40,
    bgcolor: "background.paper",
    fontSize: 14,
    "& fieldset": { borderColor: "divider", borderRadius: 0 },
    "&:hover fieldset": { borderColor: "text.primary" },
    "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1 },
  },
} as const;

export default function CampaignsPage() {
  const [q, setQ] = useState("");
  const [submittedQ, setSubmittedQ] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const queryKey = useMemo(
    () =>
      JSON.stringify({
        q: submittedQ,
        status,
        page,
        reloadToken,
      }),
    [submittedQ, status, page, reloadToken],
  );
  const [state, setState] = useState<LoadState>({
    status: "loading",
    key: queryKey,
  });

  useEffect(() => {
    analytics.campaignListView();
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    const parsed = JSON.parse(queryKey) as {
      q: string;
      status: string;
      page: number;
    };
    void listCampaigns({
      q: parsed.q || undefined,
      status: parsed.status || undefined,
      page: parsed.page,
      pageSize: 12,
      signal: abort.signal,
    })
      .then((data) => {
        if (!abort.signal.aborted) {
          setState({ status: "ok", key: queryKey, data });
        }
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setState({
          status: "error",
          key: queryKey,
          message:
            cause instanceof CampaignApiError
              ? cause.message
              : "No se pudieron cargar las campañas.",
        });
      });
    return () => abort.abort();
  }, [queryKey]);

  const loading = state.key !== queryKey || state.status === "loading";
  const error = state.key === queryKey && state.status === "error" ? state.message : "";
  const data = state.key === queryKey && state.status === "ok" ? state.data : null;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const heading =
    status === "paused"
      ? "CAMPAÑAS PAUSADAS"
      : status === "closed"
        ? "CAMPAÑAS CERRADAS"
        : status === ""
          ? "CAMPAÑAS"
          : "CAMPAÑAS ACTIVAS";

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.paper", color: "text.primary" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 4, lg: 7 } }}>
        <Typography sx={{ m: 0, color: "secondary.main", fontSize: 13, fontWeight: 600 }}>
          CAMPAÑAS / COSTA RICA
        </Typography>
        <Typography
          component="h1"
          variant="h1"
          sx={{ mt: 1.5, fontSize: { xs: 40, lg: 55 }, lineHeight: 0.95 }}
        >
          {heading}
        </Typography>
        <Typography sx={{ mt: 2, maxWidth: 720, color: "text.secondary", fontSize: 17 }}>
          Explorá emergencias y encontrá cómo aportar. Datos de demostración.
        </Typography>

        <Box
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSubmittedQ(q.trim());
          }}
          sx={{
            mt: 4,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            gap: 2,
          }}
        >
          <Box sx={{ flex: "1 1 280px", maxWidth: { lg: 472 } }}>
            <Typography
              component="label"
              htmlFor="campaign-search"
              sx={{ display: "block", mb: 0.75, fontSize: 13, fontWeight: 600 }}
            >
              Nombre o ubicación
            </Typography>
            <TextField
              id="campaign-search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Buscar campañas"
              fullWidth
              sx={fieldSx}
              slotProps={{ htmlInput: { "aria-label": "Nombre o ubicación" } }}
            />
          </Box>
          <Box sx={{ width: { xs: "100%", sm: 240 } }}>
            <Typography
              component="label"
              id="campaign-status-label"
              htmlFor="campaign-status-filter"
              sx={{ display: "block", mb: 0.75, fontSize: 13, fontWeight: 600 }}
            >
              Estado
            </Typography>
            <Select
              id="campaign-status-filter"
              labelId="campaign-status-label"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              fullWidth
              sx={{
                borderRadius: 0,
                height: 40,
                bgcolor: "background.paper",
                fontSize: 14,
                "& .MuiOutlinedInput-notchedOutline": { borderColor: "divider", borderRadius: 0 },
                "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "text.primary" },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                  borderColor: "primary.main",
                  borderWidth: 1,
                },
              }}
            >
              <MenuItem value="active">Activas</MenuItem>
              <MenuItem value="paused">Pausadas</MenuItem>
              <MenuItem value="closed">Cerradas</MenuItem>
              <MenuItem value="">Todos los públicos</MenuItem>
            </Select>
          </Box>
          <Button type="submit" variant="contained" color="primary" sx={{ minHeight: 49, minWidth: 139, px: 2 }}>
            Buscar
          </Button>
          <Button
            type="button"
            onClick={() => {
              setStatus("paused");
              setPage(1);
            }}
            sx={{
              minHeight: 49,
              px: 1,
              color: "text.primary",
              fontWeight: 600,
              ...motionSx,
              "&:hover": { color: "secondary.main", bgcolor: "transparent" },
            }}
          >
            Ver pausadas
          </Button>
        </Box>

        <Box sx={{ mt: 4 }}>
          {loading && <CoraLoading message={CORA_LOADING.campaigns} />}
          {error && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" onClick={() => setReloadToken((value) => value + 1)}>
                  Reintentar
                </Button>
              }
            >
              {error}
            </Alert>
          )}
          {!loading && !error && data?.items.length === 0 && (
            <Typography>
              {submittedQ || status
                ? "No hay campañas para esta búsqueda."
                : "Todavía no hay campañas públicas."}
            </Typography>
          )}
          <Box
            sx={{
              display: "grid",
              gap: "17px",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1fr" },
            }}
          >
            {data?.items.map((campaign, index) => (
              <CampaignPoster
                key={campaign.id}
                campaign={campaign}
                band={CARD_BANDS[index % CARD_BANDS.length] ?? "primary.main"}
              />
            ))}
          </Box>
          {data && data.total > data.pageSize && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 4 }}>
              <Button
                variant="outlined"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
                sx={{ minHeight: 44 }}
              >
                Anterior
              </Button>
              <Typography sx={{ fontWeight: 600 }}>
                Página {page} de {totalPages}
              </Typography>
              <Button
                variant="outlined"
                disabled={page >= totalPages}
                onClick={() => setPage((value) => value + 1)}
                sx={{ minHeight: 44 }}
              >
                Siguiente
              </Button>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function CampaignPoster({
  campaign,
  band,
}: {
  campaign: CampaignSummary;
  band: (typeof CARD_BANDS)[number];
}) {
  const place = (campaign.subdivisionLabel || campaign.location || "Costa Rica").toUpperCase();
  const progress = Math.max(0, Math.min(100, campaign.progress.barPercent));

  return (
    <Box
      component="article"
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: 320,
        bgcolor: "background.default",
        border: "1px solid",
        borderColor: "divider",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          minHeight: 63,
          px: 2,
          bgcolor: band,
        }}
      >
        <Typography sx={{ fontSize: 16, fontWeight: 600 }}>{place}</Typography>
        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{statusLabel(campaign.status)}</Typography>
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", flex: 1, px: 2, pt: 2.5, pb: 2 }}>
        <Typography
          component="h2"
          variant="h3"
          sx={{ fontSize: 28, lineHeight: 1.05, textTransform: "uppercase" }}
        >
          {campaign.name}
        </Typography>
        <Typography sx={{ mt: "auto", pt: 2, color: "text.secondary", fontSize: 14, fontWeight: 600 }}>
          Meta · {campaign.goalAmount} {campaign.assetCode}
        </Typography>
        <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 14, fontWeight: 600 }}>
          Recaudado · {campaign.raisedConfirmed} {campaign.assetCode}
        </Typography>
        <Typography sx={{ mt: 1, fontSize: 15, fontWeight: 600 }}>
          {campaign.progress.percentLabel}
        </Typography>
        <Box
          sx={{ mt: 1, height: 9, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}
          role="meter"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progreso ${campaign.progress.percentLabel}`}
        >
          <Box
            sx={{
              width: `${progress}%`,
              height: "100%",
              bgcolor: "primary.main",
              transition: "width 240ms ease",
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
            }}
          />
        </Box>
        <Button
          component={Link}
          href={`/campanas/${campaign.id}`}
          variant="outlined"
          sx={{ mt: 2, minHeight: 49, bgcolor: "background.paper" }}
        >
          Ver campaña&nbsp;&nbsp;→
        </Button>
      </Box>
    </Box>
  );
}
