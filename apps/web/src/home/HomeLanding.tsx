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
import { CORA_LOADING, CoraLoading } from "../components/CoraLoading";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { EmergenciesMap } from "../map/EmergenciesMap";
import {
  bandShiftSx,
  birdDriftSx,
  birdQuietSx,
  drawLine,
  landingMotionRootSx,
  maskSoft,
  maskX,
  maskY,
  panelClip,
  typeMaskSx,
} from "./landingMotion";

/** Bandas del frame 5:14 que el generador MUI todavía no expone como claves de paleta. */
const CARD_BANDS = ["primary.main", "#DEDACB", "#E5CFBE"] as const;
const NO_CAMPAIGNS: CampaignSummary[] = [];
const HERO_FILE =
  "https://commons.wikimedia.org/wiki/File:IBPA_134806_-_Entrega_de_cestas_b%C3%A1sicas_para_apoiar_os_abrigos_-_2024-05-13_-_Julio_Ferreira-PMPA.jpeg";

const gutter = { xs: 2, lg: "58px" } as const;

const textLinkSx = {
  color: "text.primary",
  fontWeight: 600,
  textDecoration: "none",
  transition: "color 180ms ease",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  "&:hover": { color: "secondary.main" },
} as const;

const heroTitleSx = {
  m: 0,
  width: "100%",
  fontFamily: "var(--font-anton), Anton, sans-serif",
  fontWeight: 400,
  fontSize: "clamp(2.55rem, 16.05cqw, 16rem)",
  lineHeight: 0.92,
  letterSpacing: 0,
  textAlign: "left",
} as const;

const heroWipeEase = "cubic-bezier(0.77, 0, 0.18, 1)";

let heroWipeDone = false;

export function HomeLanding() {
  const [campaigns, setCampaigns] = useState<CampaignSummary[] | null>(null);
  const [error, setError] = useState("");
  const [heroPhotoReady, setHeroPhotoReady] = useState(false);
  const [heroDrift, setHeroDrift] = useState(false);
  const playHeroWipe = heroPhotoReady && !heroWipeDone;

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

  useEffect(() => {
    const photo = new Image();
    photo.onload = () => setHeroPhotoReady(true);
    photo.src = "/brand/hero-cestas-porto-alegre.jpg";
    return () => {
      photo.onload = null;
    };
  }, []);

  const example = campaigns?.[0];
  const donateHref = example ? `/campanas/${example.id}/donar` : "/campanas";
  const materialHref = example ? `/campanas/${example.id}/aportar` : "/campanas";

  return (
    <Box sx={{ bgcolor: "background.paper", color: "text.primary", ...landingMotionRootSx }}>
      <SiteHeader />

      <Box
        component="section"
        aria-label="Inicio"
        sx={{
          bgcolor: "background.default",
          px: "5%",
          pt: { xs: 2.5, md: 3 },
          pb: { xs: 2.5, md: 3 },
          overflowX: "clip",
          containerType: "inline-size",
        }}
      >
        <Typography
          component="p"
          sx={{ m: 0, mb: "12px", color: "secondary.main", fontSize: 14, fontWeight: 600 }}
        >
          SOLIDARIDAD EN COSTA RICA
        </Typography>
        <Box sx={{ position: "relative", display: "grid" }}>
          <Typography component="h1" sx={{ ...heroTitleSx, gridArea: "1 / 1", color: "text.primary" }}>
            {"AYUDAR NOS"}
            <br />
            {"HACE HUMANOS."}
          </Typography>
          {heroPhotoReady ? (
            <Box
              aria-hidden
              onAnimationEnd={(event) => {
                if (event.animationName !== "coraHeroWipe") return;
                heroWipeDone = true;
                setHeroDrift(true);
              }}
              sx={{
                gridArea: "1 / 1",
                pointerEvents: "none",
                clipPath: playHeroWipe ? "inset(0 100% 0 0)" : "inset(0 0 0 0)",
                "@keyframes coraHeroWipe": {
                  from: { clipPath: "inset(0 100% 0 0)" },
                  to: { clipPath: "inset(0 0 0 0)" },
                },
                "@media (prefers-reduced-motion: no-preference)": playHeroWipe
                  ? {
                      "html[data-cora-enter] &": {
                        animationName: "coraHeroWipe",
                        animationDuration: "1.6s",
                        animationDelay: "0.3s",
                        animationTimingFunction: heroWipeEase,
                        animationFillMode: "both",
                        animationIterationCount: 1,
                      },
                    }
                  : {},
                "@media (prefers-reduced-motion: reduce)": {
                  clipPath: "inset(0 0 0 0)",
                  animation: "none",
                },
                "@supports not ((-webkit-background-clip: text) or (background-clip: text))": {
                  visibility: "hidden",
                },
              }}
            >
              <Box
                component="p"
                sx={{
                  ...heroTitleSx,
                  color: "transparent",
                  backgroundImage: "url(/brand/hero-cestas-porto-alegre.jpg)",
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "100% auto",
                  backgroundPosition: "center 38%",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  ...(heroDrift
                    ? {
                        "@keyframes coraHeroStill": {
                          "0%, 72%": { backgroundPosition: "center 38%" },
                          "100%": { backgroundPosition: "center 43%" },
                        },
                        "@supports (animation-timeline: view())": {
                          "@media (prefers-reduced-motion: no-preference)": {
                            animationName: "coraHeroStill",
                            animationDuration: "auto",
                            animationTimingFunction: "linear",
                            animationFillMode: "both",
                            animationTimeline: "view()",
                            animationRange: "cover 0% cover 100%",
                          },
                        },
                      }
                    : {}),
                }}
              >
                {"AYUDAR NOS"}
                <br />
                {"HACE HUMANOS."}
              </Box>
            </Box>
          ) : null}
          <Box
            aria-hidden
            sx={{
              position: "absolute",
              right: "0.15em",
              bottom: "0.12em",
              width: { xs: 72, sm: 132, lg: 156 },
              height: "4px",
              bgcolor: "primary.main",
              transformOrigin: "left center",
              "@media (prefers-reduced-motion: no-preference)": {
                "html[data-cora-enter] &": {
                  animationName: "coraDraw",
                  animationDuration: "0.55s",
                  animationDelay: "1.45s",
                  animationTimingFunction: heroWipeEase,
                  animationFillMode: "both",
                  animationIterationCount: 1,
                },
              },
            }}
          />
        </Box>
        <Typography sx={{ mt: "20px", maxWidth: 420, fontSize: { xs: 18, lg: 20 }, lineHeight: 1.35 }}>
          Encontrá comunidades que necesitan apoyo y elegí cómo aportar.
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: "22px" }}>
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
        <Box component={Link} href="/mapa" sx={{ ...textLinkSx, mt: "14px", fontSize: 15, alignSelf: "flex-start" }}>
          Ver el mapa de emergencias&nbsp;&nbsp;→
        </Box>
        <Typography sx={{ mt: "12px", maxWidth: 640, color: "text.secondary", fontSize: 11, fontWeight: 600, lineHeight: 1.45 }}>
          Julio Ferreira / PMPA ·{" "}
          <Box
            component="a"
            href={HERO_FILE}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: "inherit", "&:focus-visible": { outline: "2px solid", outlineColor: "text.primary", outlineOffset: 2 } }}
          >
            Banco de Imagens da Prefeitura de Porto Alegre
          </Box>
          {" · "}
          <Box
            component="a"
            href={`${HERO_FILE}#Licensing`}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: "inherit", "&:focus-visible": { outline: "2px solid", outlineColor: "text.primary", outlineOffset: 2 } }}
          >
            Uso libre con atribución
          </Box>
        </Typography>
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
        <Box sx={bandShiftSx}>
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
            ...birdQuietSx,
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
            <Box component="h2" sx={{ ...typeMaskSx, m: 0 }}>
              <Typography component="span" variant="h2" sx={{ display: "block", m: 0, fontSize: { xs: 36, lg: 50 }, lineHeight: 1, ...maskY("entry 0% cover 32%") }}>
                CAMPAÑAS ACTIVAS
              </Typography>
            </Box>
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
          <CoraLoading message={CORA_LOADING.campaigns} />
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
          <Box component="h2" sx={{ ...typeMaskSx, m: 0 }}>
            <Typography component="span" variant="h2" sx={{ display: "block", m: 0, fontSize: { xs: 40, lg: 55 }, lineHeight: 0.95, ...maskY("entry 0% cover 28%") }}>
              TU AYUDA
            </Typography>
          </Box>
          <Box sx={{ ...typeMaskSx, mt: 1 }}>
            <Typography
              component="span"
              sx={{
                display: "block",
                m: 0,
                fontFamily: "var(--font-anton), Anton, sans-serif",
                fontSize: { xs: 40, lg: 55 },
                lineHeight: 0.95,
                color: "secondary.main",
                ...maskY("entry 12% cover 40%"),
              }}
            >
              EMPIEZA ACÁ.
            </Typography>
          </Box>
          <Box
            aria-hidden
            sx={{
              mt: 2.5,
              width: 112,
              height: "2px",
              bgcolor: "primary.main",
              transformOrigin: "left center",
              ...drawLine("entry 8% cover 50%"),
            }}
          />
          <Box sx={typeMaskSx}>
            <Typography sx={{ display: "block", mt: 2, maxWidth: 420, fontSize: 19, lineHeight: 1.4, ...maskSoft("entry 24% cover 58%") }}>
              Explorá el mapa por ubicación y conocé qué necesita cada comunidad.
            </Typography>
          </Box>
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
        <Box sx={{ minWidth: 0, width: "100%", maxWidth: 520, mx: "auto" }}>
          <EmergenciesMap
            items={campaigns ?? NO_CAMPAIGNS}
            focusCountry="CR"
            lockFrame
            interactive={false}
            height={{ xs: 400, lg: 520 }}
            ariaLabel="Mapa de Costa Rica"
          />
        </Box>
      </Box>

      <Box sx={{ px: gutter, pt: { xs: 6, lg: 8 }, pb: { xs: 2, lg: 4 } }}>
        <Box component="h2" sx={{ ...typeMaskSx, m: 0, mb: 4 }}>
          <Typography component="span" variant="h2" sx={{ display: "block", m: 0, fontSize: { xs: 34, lg: 46 }, lineHeight: 1, ...maskY("entry 0% cover 30%") }}>
            DOS FORMAS DE APORTAR
          </Typography>
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            gap: { xs: 2, md: "28px" },
          }}
        >
          <Box sx={{ bgcolor: "primary.main", color: "text.primary", minHeight: 213, p: { xs: 3, lg: 4 }, ...panelClip("left", "entry 12% cover 46%") }}>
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
          <Box sx={{ bgcolor: "background.default", color: "text.primary", minHeight: 213, p: { xs: 3, lg: 4 }, ...panelClip("right", "entry 24% cover 58%") }}>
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
          <Box sx={typeMaskSx}>
            <Typography component="p" sx={{ display: "block", m: 0, fontFamily: "var(--font-anton), Anton, sans-serif", fontSize: { xs: 36, sm: 48, lg: 58 }, lineHeight: 1.05, ...maskX("entry 0% cover 34%") }}>
              UN PEQUEÑO GESTO.
            </Typography>
          </Box>
          <Box sx={{ ...typeMaskSx, mt: 1 }}>
            <Typography component="p" sx={{ display: "block", m: 0, fontFamily: "var(--font-anton), Anton, sans-serif", fontSize: { xs: 36, sm: 48, lg: 58 }, lineHeight: 1.05, ...maskX("entry 16% cover 48%") }}>
              UN GRAN CAMBIO.
            </Typography>
          </Box>
        </Box>
        <Box
          component="img"
          src="/brand/hummingbird-black.svg"
          alt=""
          width={392}
          height={275}
          sx={{ display: "block", width: { xs: 220, lg: 392 }, height: "auto", objectFit: "contain", ...birdDriftSx }}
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
