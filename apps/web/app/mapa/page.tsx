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
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { LATAM_COUNTRIES } from "@humanitarian-platform/shared";
import { SiteHeader } from "../../src/components/SiteHeader";
import { useSessionProfile } from "../../src/auth/useSessionProfile";
import { CampaignCard } from "../../src/campaigns/CampaignCard";
import {
  CampaignApiError,
  listCampaigns,
  type CampaignListResponse,
} from "../../src/campaigns/api";
import { EmergenciesMap } from "../../src/map/EmergenciesMap";
import { analytics } from "../../src/lib/analytics";

type LoadState =
  | { status: "loading"; key: string }
  | { status: "ok"; key: string; data: CampaignListResponse }
  | { status: "error"; key: string; message: string };

export default function MapPage() {
  const { profile } = useSessionProfile();
  const [q, setQ] = useState("");
  const [submittedQ, setSubmittedQ] = useState("");
  const [status, setStatus] = useState("");
  const [country, setCountry] = useState("");
  /** empty = ver todas; "profile" = filter by profile country; ISO = explicit */
  const [donorFilter, setDonorFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const donorCountryParam =
    donorFilter === "profile"
      ? profile?.countryCode ?? undefined
      : donorFilter || undefined;
  const queryKey = useMemo(
    () =>
      JSON.stringify({
        q: submittedQ,
        status,
        country,
        donorCountry: donorCountryParam ?? "",
      }),
    [submittedQ, status, country, donorCountryParam],
  );
  const [state, setState] = useState<LoadState>({
    status: "loading",
    key: queryKey,
  });

  useEffect(() => {
    analytics.mapaView();
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    const parsed = JSON.parse(queryKey) as {
      q: string;
      status: string;
      country: string;
      donorCountry: string;
    };
    void listCampaigns({
      q: parsed.q || undefined,
      status: parsed.status || undefined,
      country: parsed.country || undefined,
      donorCountry: parsed.donorCountry || undefined,
      page: 1,
      pageSize: 50,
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
              : "No se pudieron cargar las emergencias.",
        });
      });
    return () => abort.abort();
  }, [queryKey]);

  const loading = state.key !== queryKey || state.status === "loading";
  const error =
    state.key === queryKey && state.status === "error" ? state.message : "";
  const data = state.key === queryKey && state.status === "ok" ? state.data : null;
  const items = data?.items ?? [];
  const mapped = items.filter(
    (item) => item.latitude != null && item.longitude != null,
  );
  const withoutCoords = items.length - mapped.length;
  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom>
              Mapa de emergencias
            </Typography>
            <Typography color="text.secondary">
              Explorá campañas públicas con ubicación confirmada y abrí el
              detalle para donar cuando la campaña esté lista.
            </Typography>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              setSubmittedQ(q.trim());
            }}
          >
            <TextField
              label="Buscar"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel id="map-status">Estado</InputLabel>
              <Select
                labelId="map-status"
                label="Estado"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <MenuItem value="">Todos públicos</MenuItem>
                <MenuItem value="active">Activas</MenuItem>
                <MenuItem value="paused">Pausadas</MenuItem>
                <MenuItem value="closed">Cerradas</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel id="map-country">País emergencia</InputLabel>
              <Select
                labelId="map-country"
                label="País emergencia"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
              >
                <MenuItem value="">Todos</MenuItem>
                {LATAM_COUNTRIES.map((row) => (
                  <MenuItem key={row.code} value={row.code}>
                    {row.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel id="map-donor">Quién puede ayudar</InputLabel>
              <Select
                labelId="map-donor"
                label="Quién puede ayudar"
                value={donorFilter}
                onChange={(event) => setDonorFilter(event.target.value)}
              >
                <MenuItem value="">Ver todas</MenuItem>
                <MenuItem value="profile" disabled={!profile?.countryCode}>
                  Mi país
                  {profile?.countryCode ? ` (${profile.countryCode})` : ""}
                </MenuItem>
                {LATAM_COUNTRIES.map((row) => (
                  <MenuItem key={row.code} value={row.code}>
                    {row.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button type="submit" variant="contained" sx={{ minHeight: 44 }}>
              Filtrar
            </Button>
          </Stack>

          {loading && <Typography role="status">Cargando mapa…</Typography>}
          {error && (
            <Alert
              severity="error"
              action={
                <Button
                  color="inherit"
                  onClick={() => setSubmittedQ((value) => value)}
                >
                  Reintentar
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {!loading && !error && items.length === 0 && (
            <Alert severity="info">
              No hay emergencias públicas para este filtro.
            </Alert>
          )}

          {!loading && !error && (
            <>
              <EmergenciesMap
                items={mapped}
                selectedId={selectedId}
                focusCountry={country || null}
                onSelect={setSelectedId}
              />
              {withoutCoords > 0 && (
                <Alert severity="info">
                  {withoutCoords} campaña(s) pública(s) sin coordenadas
                  confirmadas: siguen en el listado, pero no aparecen como
                  marcador.
                </Alert>
              )}
              {selected && (
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="h6">{selected.name}</Typography>
                  <Typography color="text.secondary">
                    {selected.location} · {selected.raisedConfirmed} /{" "}
                    {selected.goalAmount} USDC
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                    <Button
                      component={Link}
                      href={`/campanas/${selected.id}`}
                      variant="contained"
                    >
                      Ver detalle
                    </Button>
                    {selected.acceptsDonations && (
                      <Button
                        component={Link}
                        href={`/campanas/${selected.id}/donar`}
                        variant="outlined"
                      >
                        Donar
                      </Button>
                    )}
                  </Stack>
                </Paper>
              )}
              <Stack spacing={2}>
                {items.map((item) => (
                  <Box
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    sx={{ cursor: "pointer" }}
                  >
                    <CampaignCard campaign={item} />
                  </Box>
                ))}
              </Stack>
            </>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
