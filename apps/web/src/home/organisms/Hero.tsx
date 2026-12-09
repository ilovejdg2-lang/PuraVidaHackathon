"use client";

import { useEffect, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import Link from "next/link";
import { textLinkSx } from "../homeLayout";

const HERO_FILE =
  "https://commons.wikimedia.org/wiki/File:IBPA_134806_-_Entrega_de_cestas_b%C3%A1sicas_para_apoiar_os_abrigos_-_2024-05-13_-_Julio_Ferreira-PMPA.jpeg";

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

export function Hero() {
  const [heroPhotoReady, setHeroPhotoReady] = useState(false);
  const [heroDrift, setHeroDrift] = useState(false);
  const playHeroWipe = heroPhotoReady && !heroWipeDone;

  useEffect(() => {
    const photo = new Image();
    photo.onload = () => setHeroPhotoReady(true);
    photo.src = "/brand/hero-cestas-porto-alegre.jpg";
    return () => {
      photo.onload = null;
    };
  }, []);

  return (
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
  );
}
