"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { SiteHeader } from "../../src/components/SiteHeader";
import { CampaignCard } from "../../src/campaigns/CampaignCard";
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

export default function CampaignsPage() {
  const [q, setQ] = useState("");
  const [submittedQ, setSubmittedQ] = useState("");
  const [status, setStatus] = useState("");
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

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom>
              Campañas
            </Typography>
            <Typography color="text.secondary">
              Emergencias humanitarias con meta en USDC y seguimiento público del
              progreso confirmado.
            </Typography>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setSubmittedQ(q.trim());
            }}
          >
            <TextField
              label="Buscar por nombre o ubicación"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              fullWidth
              slotProps={{
                htmlInput: { "aria-label": "Buscar campañas" },
              }}
            />
            <FormControl sx={{ minWidth: 180 }}>
              <InputLabel id="campaign-status-filter">Estado</InputLabel>
              <Select
                labelId="campaign-status-filter"
                label="Estado"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
              >
                <MenuItem value="">Todos los públicos</MenuItem>
                <MenuItem value="active">Activas</MenuItem>
                <MenuItem value="paused">Pausadas</MenuItem>
                <MenuItem value="closed">Cerradas</MenuItem>
              </Select>
            </FormControl>
            <Button type="submit" variant="contained" sx={{ minHeight: 44 }}>
              Buscar
            </Button>
          </Stack>

          {loading && (
            <Typography role="status">Cargando campañas…</Typography>
          )}
          {error && (
            <Alert
              severity="error"
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => setReloadToken((value) => value + 1)}
                >
                  Reintentar
                </Button>
              }
            >
              {error}
            </Alert>
          )}
          {!loading && !error && data?.items.length === 0 && (
            <Alert severity="info">
              {submittedQ || status
                ? "No hay resultados para esa búsqueda o filtro."
                : "Todavía no hay campañas públicas."}
            </Alert>
          )}

          <Box
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, 1fr)",
                md: "repeat(3, 1fr)",
              },
            }}
          >
            {data?.items.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </Box>

          {data && data.total > data.pageSize && (
            <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
              <Button
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Anterior
              </Button>
              <Typography>
                Página {page} de {totalPages}
              </Typography>
              <Button
                disabled={page >= totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Siguiente
              </Button>
            </Stack>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
