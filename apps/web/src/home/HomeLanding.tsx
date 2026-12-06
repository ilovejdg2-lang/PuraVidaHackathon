"use client";

import { useEffect, useState } from "react";
import { Alert, Box, Button, Typography } from "@mui/material";
import Link from "next/link";
import type { CampaignSummary } from "@humanitarian-platform/shared";
import {
  CampaignApiError,
  listCampaigns,
} from "../campaigns/api";
import { statusLabel } from "../campaigns/labels";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";

/** Bandas del frame 5:14 que el generador MUI todavía no expone como claves de paleta. */
const CARD_BANDS = ["primary.main", "#DEDACB", "#E5CFBE"] as const;
const MAP_WASH = "#CED9D5";

const gutter = { xs: 2, lg: "58px" } as const;

const textLinkSx = {
  color: "text.primary",
  fontWeight: 600,
  textDecoration: "none",
  transition: "color 180ms ease",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  "&:hover": { color: "secondary.main" },
} as const;

const places = [
  { label: "Liberia", left: "24%", top: "33%" },
  { label: "Zona Norte", left: "43%", top: "34%" },
  { label: "Limón", left: "71%", top: "56%" },
] as const;

export function HomeLanding() {
  const [campaigns, setCampaigns] = useState<CampaignSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    void listCampaigns({
      status: "active",
      page: 1,
      pageSize: 3,
      signal: abort.signal,
    })
      .then((data) => {
        if (!abort.signal.aborted) setCampaigns(data.items);
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setCampaigns([]);
        setError(
          cause instanceof CampaignApiError
            ? cause.message
            : "No se pudieron cargar las campañas.",
        );
      });
    return () => abort.abort();
  }, []);

  const example = campaigns?.[0];
  const donateHref = example ? `/campanas/${example.id}/donar` : "/campanas";
  const materialHref = example ? `/campanas/${example.id}/aportar` : "/campanas";

  return (
    <Box sx={{ bgcolor: "background.paper", color: "text.primary" }}>
      <SiteHeader />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 6fr) minmax(0, 6.8fr)" },
          bgcolor: "background.default",
          minHeight: { lg: 600 },
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            px: gutter,
            py: { xs: 6, lg: 8 },
          }}
        >
          <Typography
            component="p"
            sx={{ m: 0, mb: 3, color: "secondary.main", fontSize: 14, fontWeight: 600 }}
          >
            SOLIDARIDAD EN COSTA RICA
          </Typography>
          <Typography
            component="h1"
            variant="h1"
            sx={{ m: 0, fontSize: { xs: 52, sm: 68, lg: 84 }, lineHeight: 0.92 }}
          >
            AYUDAR NOS
          </Typography>
          <Typography
            component="p"
            sx={{
              m: 0,
              mt: 1,
              fontFamily: "var(--font-anton), Anton, sans-serif",
              fontSize: { xs: 44, sm: 58, lg: 74 },
              lineHeight: 0.95,
              color: "secondary.main",
            }}
          >
            HACE HUMANOS.
          </Typography>
          <Typography sx={{ mt: 4, maxWidth: 470, fontSize: { xs: 18, lg: 21 }, lineHeight: 1.4 }}>
            Encontrá comunidades que necesitan apoyo y elegí cómo aportar.
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 4 }}>
            <Button
              component={Link}
              href="/campanas"
              variant="contained"
              color="primary"
              sx={{ minHeight: 49, minWidth: { sm: 224 }, px: 2 }}
            >
              Explorar campañas&nbsp;&nbsp;→
            </Button>
            <Button
              component={Link}
              href="/cuenta"
              variant="outlined"
              sx={{ minHeight: 49, minWidth: { sm: 242 }, px: 2 }}
            >
              Ingresar con mi cuenta
            </Button>
          </Box>
          <Box component={Link} href="/mapa" sx={{ ...textLinkSx, mt: 3, fontSize: 15, alignSelf: "flex-start" }}>
            Ver el mapa de emergencias&nbsp;&nbsp;→
          </Box>
        </Box>

        <Box sx={{ position: "relative", minHeight: { xs: 320, lg: 600 } }}>
          <Box
            component="img"
            src="/brand/hero-arenal.png"
            alt="Volcán Arenal"
            sx={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
          <Box
            sx={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              bgcolor: "text.primary",
              color: "background.paper",
              px: 1.5,
              py: 0.75,
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            Volcán Arenal · The World Factbook · Dominio público
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          bgcolor: "text.primary",
          color: "background.paper",
          px: gutter,
          py: { xs: 3, lg: 4 },
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 3,
          minHeight: { lg: 128 },
        }}
      >
        <Box>
          <Typography
            component="p"
            sx={{
              m: 0,
              fontFamily: "var(--font-anton), Anton, sans-serif",
              fontSize: { xs: 22, sm: 30 },
              lineHeight: 1.1,
            }}
          >
            ENCONTRÁ&nbsp;&nbsp;·&nbsp;&nbsp;APORTÁ&nbsp;&nbsp;·&nbsp;&nbsp;DA SEGUIMIENTO
          </Typography>
          <Typography sx={{ mt: 1.5, fontSize: 15, color: "background.paper" }}>
            Todo el recorrido desde CORA, en un mismo lugar.
          </Typography>
        </Box>
        <Box
          component="img"
          src="/brand/hummingbird-orange.svg"
          alt="Mascota de CORA, colibrí naranja"
          width={142}
          height={105}
          sx={{
            display: "block",
            width: { xs: 88, lg: 142 },
            height: "auto",
            objectFit: "contain",
            flexShrink: 0,
          }}
        />
      </Box>

      <Box sx={{ px: gutter, py: { xs: 6, lg: 8 } }}>
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 2,
            mb: 4,
          }}
        >
          <Box>
            <Typography component="h2" variant="h2" sx={{ fontSize: { xs: 36, lg: 50 }, lineHeight: 1 }}>
              CAMPAÑAS ACTIVAS
            </Typography>
            <Typography sx={{ mt: 2, color: "text.secondary", fontSize: 16 }}>
              Conocé las necesidades antes de elegir cómo ayudar. Campañas de demostración.
            </Typography>
          </Box>
          <Button
            component={Link}
            href="/campanas"
            variant="outlined"
            sx={{ minHeight: 49, minWidth: { sm: 251 }, px: 2 }}
          >
            Ver todas las campañas
          </Button>
        </Box>

        {campaigns === null ? (
          <Typography role="status">Cargando campañas…</Typography>
        ) : null}
        {error ? <Alert severity="error">{error}</Alert> : null}
        {campaigns && campaigns.length === 0 && !error ? (
          <Typography>No hay campañas activas en este momento.</Typography>
        ) : null}
        {campaigns && campaigns.length > 0 ? (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1fr" },
              gap: "17px",
            }}
          >
            {campaigns.map((campaign, index) => (
              <CampaignPoster
                key={campaign.id}
                campaign={campaign}
                band={CARD_BANDS[index % CARD_BANDS.length] ?? "primary.main"}
              />
            ))}
          </Box>
        ) : null}
      </Box>

      <Box
        sx={{
          bgcolor: "background.default",
          px: gutter,
          py: { xs: 6, lg: 8 },
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 5fr) minmax(280px, 7fr)" },
          gap: { xs: 4, lg: 6 },
          alignItems: "center",
        }}
      >
        <Box>
          <Typography component="h2" variant="h2" sx={{ fontSize: { xs: 40, lg: 55 }, lineHeight: 0.95 }}>
            TU AYUDA
          </Typography>
          <Typography
            component="p"
            sx={{
              m: 0,
              mt: 1,
              fontFamily: "var(--font-anton), Anton, sans-serif",
              fontSize: { xs: 40, lg: 55 },
              lineHeight: 0.95,
              color: "secondary.main",
            }}
          >
            EMPIEZA ACÁ.
          </Typography>
          <Typography sx={{ mt: 3, maxWidth: 420, fontSize: 19, lineHeight: 1.4 }}>
            Explorá el mapa por ubicación y conocé qué necesita cada comunidad.
          </Typography>
          <Button
            component={Link}
            href="/mapa"
            variant="contained"
            color="primary"
            sx={{ mt: 4, minHeight: 49, minWidth: { sm: 212 }, px: 2 }}
          >
            Abrir mapa&nbsp;&nbsp;→
          </Button>
        </Box>
        <Box
          sx={{
            position: "relative",
            bgcolor: MAP_WASH,
            border: "1px solid",
            borderColor: "divider",
            minHeight: { xs: 300, lg: 400 },
            px: { xs: 2, lg: 4 },
            pt: { xs: 3, lg: 4 },
            pb: 5,
          }}
        >
          <Box sx={{ position: "relative", width: "min(540px, 100%)", mx: "auto" }}>
            <Box
              component="img"
              src="/brand/costa-rica.svg"
              alt="Contorno de Costa Rica"
              sx={{ display: "block", width: "100%", height: "auto" }}
            />
            {places.map((place) => (
              <Box
                key={place.label}
                sx={{ position: "absolute", left: place.left, top: place.top }}
              >
                <Box
                  component="img"
                  src="/brand/map-pin.svg"
                  alt=""
                  width={23}
                  height={30}
                  sx={{ display: "block", width: 23, height: 30 }}
                />
                <Box
                  component={Link}
                  href="/mapa"
                  sx={{ ...textLinkSx, display: "inline-block", mt: 0.25, fontSize: 11 }}
                >
                  {place.label}
                </Box>
              </Box>
            ))}
          </Box>
          <Typography
            sx={{
              position: "absolute",
              left: 12,
              bottom: 10,
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            Costa Rica · Ubicaciones ilustrativas
          </Typography>
        </Box>
      </Box>

      <Box sx={{ px: gutter, pt: { xs: 6, lg: 8 }, pb: { xs: 2, lg: 4 } }}>
        <Typography component="h2" variant="h2" sx={{ mb: 4, fontSize: { xs: 34, lg: 46 }, lineHeight: 1 }}>
          DOS FORMAS DE APORTAR
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            gap: { xs: 2, md: "28px" },
          }}
        >
          <Box sx={{ bgcolor: "primary.main", color: "text.primary", minHeight: 213, p: { xs: 3, lg: 4 } }}>
            <Typography component="h3" variant="h3" sx={{ fontSize: 35, lineHeight: 1 }}>
              Doná fondos
            </Typography>
            <Typography sx={{ mt: 2, maxWidth: 486, fontSize: 17, lineHeight: 1.45 }}>
              Consultá el monto y revisá el envío con Stellar Testnet y Cavos.
            </Typography>
            <Box component={Link} href={donateHref} sx={{ ...textLinkSx, display: "inline-block", mt: 4, fontSize: 14 }}>
              Ver un ejemplo de donación&nbsp;&nbsp;→
            </Box>
          </Box>
          <Box sx={{ bgcolor: "background.default", color: "text.primary", minHeight: 213, p: { xs: 3, lg: 4 } }}>
            <Typography component="h3" variant="h3" sx={{ fontSize: 35, lineHeight: 1 }}>
              Aportá materiales
            </Typography>
            <Typography sx={{ mt: 2, maxWidth: 486, fontSize: 17, lineHeight: 1.45 }}>
              Elegí los recursos solicitados y coordiná un punto de recepción.
            </Typography>
            <Box component={Link} href={materialHref} sx={{ ...textLinkSx, display: "inline-block", mt: 4, fontSize: 14 }}>
              Ver un ejemplo de aporte&nbsp;&nbsp;→
            </Box>
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          mt: { xs: 4, lg: 6 },
          bgcolor: "primary.main",
          color: "text.primary",
          px: gutter,
          py: { xs: 5, lg: 7 },
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 3,
          overflow: "hidden",
        }}
      >
        <Box>
          <Typography component="p" sx={{ m: 0, fontFamily: "var(--font-anton), Anton, sans-serif", fontSize: { xs: 36, sm: 48, lg: 58 }, lineHeight: 1.05 }}>
            UN PEQUEÑO GESTO.
          </Typography>
          <Typography component="p" sx={{ m: 0, mt: 1, fontFamily: "var(--font-anton), Anton, sans-serif", fontSize: { xs: 36, sm: 48, lg: 58 }, lineHeight: 1.05 }}>
            UN GRAN CAMBIO.
          </Typography>
        </Box>
        <Box
          component="img"
          src="/brand/hummingbird-orange.svg"
          alt=""
          width={392}
          height={275}
          sx={{ display: "block", width: { xs: 220, lg: 392 }, height: "auto", objectFit: "contain" }}
        />
      </Box>

      <SiteFooter />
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
          color: "text.primary",
        }}
      >
        <Typography sx={{ fontSize: 16, fontWeight: 600 }}>{place}</Typography>
        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{statusLabel(campaign.status)}</Typography>
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", flex: 1, px: 2, pt: 2.5, pb: 2 }}>
        <Typography
          component="h3"
          variant="h3"
          sx={{ fontSize: 28, lineHeight: 1.05, textTransform: "uppercase" }}
        >
          {campaign.name}
        </Typography>
        <Typography sx={{ mt: "auto", pt: 2, color: "text.secondary", fontSize: 14, fontWeight: 600 }}>
          Meta · {campaign.goalAmount} {campaign.assetCode}
        </Typography>
        <Typography sx={{ mt: 1, fontSize: 15, fontWeight: 600 }}>
          {campaign.progress.percentLabel}
        </Typography>
        <Box
          sx={{
            mt: 1,
            height: 9,
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
          role="meter"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progreso ${campaign.progress.percentLabel}`}
        >
          <Box sx={{ width: `${progress}%`, height: "100%", bgcolor: "primary.main" }} />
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
