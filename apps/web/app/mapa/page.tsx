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
import { LATAM_COUNTRIES } from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../src/platform/organisms/SiteHeader";
import { useSessionProfile } from "../../src/auth/useSessionProfile";
import {
  CampaignApiError,
  listCampaigns,
  type CampaignListResponse,
} from "../../src/campaigns/api";
import { EmergenciesMap } from "../../src/map/organisms/EmergenciesMap";
import { analytics } from "../../src/lib/analytics";

type LoadState =
  | { status: "loading"; key: string }
  | { status: "ok"; key: string; data: CampaignListResponse }
  | { status: "error"; key: string; message: string };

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

const selectSx = {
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
} as const;

export default function MapPage() {
  const { profile } = useSessionProfile();
  const [q, setQ] = useState("");
  const [submittedQ, setSubmittedQ] = useState("");
  const [status, setStatus] = useState("");
  const [country, setCountry] = useState("");
  const [donorFilter, setDonorFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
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
        reloadToken,
      }),
    [submittedQ, status, country, donorCountryParam, reloadToken],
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

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.paper", color: "text.primary" }}>
      <SiteHeader />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "minmax(280px, 400px) minmax(0, 1fr)" },
          gridTemplateAreas: {
            xs: `"intro" "map" "list"`,
            lg: `"intro map" "list map"`,
          },
          columnGap: { lg: 5 },
          rowGap: { xs: 3, lg: 2 },
          px: { xs: 2, lg: "58px" },
          py: { xs: 4, lg: 6 },
          alignItems: "start",
        }}
      >
        <Box sx={{ gridArea: "intro" }}>
          <Typography sx={{ color: "secondary.main", fontSize: 13, fontWeight: 600 }}>
            MAPA DE EMERGENCIAS
          </Typography>
          <Typography
            component="h1"
            variant="h1"
            sx={{ mt: 1, fontSize: { xs: 40, lg: 55 }, lineHeight: 0.95, maxWidth: 620 }}
          >
            ENCONTRÁ DÓNDE
          </Typography>
          <Typography sx={{ mt: 2, color: "text.secondary", fontSize: 17 }}>
            Tu ayuda importa.
          </Typography>

          <Box
            component="form"
            onSubmit={(event) => {
              event.preventDefault();
              setSubmittedQ(q.trim());
            }}
            sx={{ mt: 3 }}
          >
            <Typography
              component="label"
              htmlFor="map-search"
              sx={{ display: "block", mb: 0.75, fontSize: 13, fontWeight: 600 }}
            >
              Buscar ubicación
            </Typography>
            <TextField
              id="map-search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Cantón o nombre"
              fullWidth
              sx={fieldSx}
            />
            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2, mt: 2 }}>
              <Box>
                <Typography
                  component="label"
                  id="map-status-label"
                  sx={{ display: "block", mb: 0.75, fontSize: 13, fontWeight: 600 }}
                >
                  Estado
                </Typography>
                <Select
                  labelId="map-status-label"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  fullWidth
                  displayEmpty
                  sx={selectSx}
                >
                  <MenuItem value="">Todos públicos</MenuItem>
                  <MenuItem value="active">Activas</MenuItem>
                  <MenuItem value="paused">Pausadas</MenuItem>
                  <MenuItem value="closed">Cerradas</MenuItem>
                </Select>
              </Box>
              <Box>
                <Typography
                  component="label"
                  id="map-country-label"
                  sx={{ display: "block", mb: 0.75, fontSize: 13, fontWeight: 600 }}
                >
                  País de emergencia
                </Typography>
                <Select
                  labelId="map-country-label"
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  fullWidth
                  displayEmpty
                  sx={selectSx}
                >
                  <MenuItem value="">Todos</MenuItem>
                  {LATAM_COUNTRIES.map((row) => (
                    <MenuItem key={row.code} value={row.code}>
                      {row.name}
                    </MenuItem>
                  ))}
                </Select>
              </Box>
            </Box>
            <Typography
              component="label"
              id="map-donor-label"
              sx={{ display: "block", mt: 2, mb: 0.75, fontSize: 13, fontWeight: 600 }}
            >
              Quién puede ayudar
            </Typography>
            <Select
              labelId="map-donor-label"
              value={donorFilter}
              onChange={(event) => setDonorFilter(event.target.value)}
              fullWidth
              displayEmpty
              sx={selectSx}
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
            <Button type="submit" variant="contained" color="primary" sx={{ mt: 2, minHeight: 44 }}>
              Buscar
            </Button>
          </Box>

          </Box>
        <Box sx={{ gridArea: "list" }} aria-live="polite">
            {loading && <CoraLoading message={CORA_LOADING.map} />}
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
            {!loading && !error && items.length === 0 && (
              <Typography>No hay emergencias públicas para este filtro.</Typography>
            )}
            {!loading && !error && items.length > 0 && (
              <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none" }}>
                {items.map((item) => {
                  const place = (item.subdivisionLabel || item.location || "Sin zona").toUpperCase();
                  const selected = item.id === selectedId;
                  return (
                    <Box
                      component="li"
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      sx={{
                        cursor: "pointer",
                        borderTop: "1px solid",
                        borderColor: "divider",
                        py: 1.25,
                        bgcolor: selected ? "background.default" : "transparent",
                        ...motionSx,
                      }}
                    >
                      <Typography sx={{ fontSize: 10, fontWeight: 600, color: "secondary.main", letterSpacing: "0.04em" }}>
                        {place}
                      </Typography>
                      <Box
                        component={Link}
                        href={`/campanas/${item.id}`}
                        onFocus={() => setSelectedId(item.id)}
                        onClick={() => setSelectedId(item.id)}
                        sx={{
                          display: "inline-block",
                          mt: 0.25,
                          color: "text.primary",
                          fontSize: 14,
                          fontWeight: 600,
                          textDecoration: "none",
                          ...motionSx,
                          "&:hover": { color: "secondary.main" },
                          "&:focus-visible": {
                            outline: "2px solid",
                            outlineColor: "primary.main",
                            outlineOffset: 3,
                          },
                        }}
                      >
                        {item.name}
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            )}
            {!loading && !error && withoutCoords > 0 && (
              <Typography sx={{ mt: 2, color: "text.secondary", fontSize: 13 }}>
                {withoutCoords} campaña(s) sin coordenadas confirmadas siguen en el listado y no aparecen como marcador.
              </Typography>
            )}
          </Box>

        <Box sx={{ gridArea: "map" }}>
          <EmergenciesMap
            items={loading || error ? [] : mapped}
            selectedId={selectedId}
            focusCountry={country || null}
            onSelect={setSelectedId}
          />
          {error ? (
            <Typography sx={{ mt: 1, color: "text.secondary", fontSize: 13 }}>
              El mapa base sigue disponible. Los marcadores aparecen cuando el listado de campañas responde.
            </Typography>
          ) : null}
        </Box>
      </Box>
    </Box>
  );
}
