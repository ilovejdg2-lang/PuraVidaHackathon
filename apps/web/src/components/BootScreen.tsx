"use client";

import { useEffect, useState } from "react";
import { Box, Typography } from "@mui/material";

const INTRO_MS = 7000;

type Phase = "cover" | "leave" | "off";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function markEntranceReady() {
  document.documentElement.dataset.coraEnter = "1";
}

export function BootScreen() {
  const [phase, setPhase] = useState<Phase>("cover");

  useEffect(() => {
    let settled = false;
    let holdTimer = 0;
    const started = performance.now();
    const finish = () => {
      if (settled) return;
      settled = true;
      markEntranceReady();
      if (prefersReducedMotion()) {
        setPhase("off");
        return;
      }
      setPhase("leave");
    };
    const safety = window.setTimeout(finish, INTRO_MS + 1500);
    const fontCap = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 900);
    });
    const fonts = document.fonts?.ready.then(() => undefined) ?? Promise.resolve();
    void Promise.race([fonts, fontCap]).then(() => {
      if (settled) return;
      const wait = Math.max(0, INTRO_MS - (performance.now() - started));
      holdTimer = window.setTimeout(() => {
        requestAnimationFrame(() => requestAnimationFrame(finish));
      }, wait);
    });
    return () => {
      settled = true;
      window.clearTimeout(safety);
      window.clearTimeout(holdTimer);
    };
  }, []);

  useEffect(() => {
    if (phase !== "leave") return;
    const safety = window.setTimeout(() => setPhase("off"), 900);
    return () => window.clearTimeout(safety);
  }, [phase]);

  if (phase === "off") return null;

  const leaving = phase === "leave";

  return (
    <Box
      role="status"
      aria-live="polite"
      aria-busy={!leaving}
      aria-label="Cargando. Preparando todo para ayudar."
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && event.propertyName === "transform" && leaving) {
          setPhase("off");
        }
      }}
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: 1600,
        bgcolor: "background.default",
        color: "text.primary",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2.25,
        px: 3,
        textAlign: "center",
        pointerEvents: leaving ? "none" : "auto",
        transform: leaving ? "translateY(-100%)" : "none",
        transition: "transform 720ms cubic-bezier(0.16, 1, 0.3, 1)",
        ...(leaving
          ? { animation: "none" }
          : {
              animation: "coraBootFailsafe 10s linear forwards",
              "@keyframes coraBootFailsafe": {
                "0%, 82%": { transform: "none" },
                "100%": { transform: "translateY(-100%)" },
              },
            }),
        "@media (prefers-reduced-motion: reduce)": { transition: "none", animation: "none" },
      }}
    >
      <Box
        component="img"
        src="/brand/hummingbird-orange.svg"
        alt=""
        width={1400}
        height={960}
        sx={{
          display: "block",
          width: { xs: 112, sm: 148 },
          height: "auto",
          "@keyframes coraHover": {
            "0%, 100%": { transform: "translate3d(0, 0, 0) rotate(-1.5deg)" },
            "50%": { transform: "translate3d(0, -7px, 0) rotate(1.5deg)" },
          },
          animation: "coraHover 2.8s ease-in-out infinite",
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      />
      <Typography
        component="p"
        sx={{
          m: 0,
          fontFamily: "var(--font-anton), Anton, sans-serif",
          fontSize: { xs: 40, sm: 52 },
          lineHeight: 1,
          letterSpacing: "0.04em",
        }}
      >
        CORA
      </Typography>
      <Typography sx={{ m: 0, fontSize: 16, lineHeight: 1.4 }}>
        Preparando todo para ayudar.
      </Typography>
      <Box
        aria-hidden
        sx={{
          width: 168,
          height: 2,
          bgcolor: "background.paper",
          overflow: "hidden",
          mt: 0.5,
        }}
      >
        <Box
          sx={{
            width: "38%",
            height: "100%",
            bgcolor: "primary.main",
            "@keyframes coraIndeterminate": {
              "0%": { transform: "translateX(-130%)" },
              "100%": { transform: "translateX(340%)" },
            },
            animation: "coraIndeterminate 1.15s ease-in-out infinite",
            "@media (prefers-reduced-motion: reduce)": {
              animation: "none",
              width: "100%",
              transform: "none",
            },
          }}
        />
      </Box>
      <Typography
        component="p"
        aria-hidden
        sx={{
          m: 0,
          mt: 0.5,
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.16em",
          color: "text.secondary",
        }}
      >
        CARGANDO
        <Box
          component="span"
          sx={{
            display: "inline-block",
            width: "1.4em",
            textAlign: "left",
            "@keyframes coraDots": {
              "0%": { opacity: 0.2 },
              "50%": { opacity: 1 },
              "100%": { opacity: 0.2 },
            },
          }}
        >
          {[0, 1, 2].map((dot) => (
            <Box
              component="span"
              key={dot}
              sx={{
                animation: "coraDots 1.2s ease-in-out infinite",
                animationDelay: `${dot * 0.18}s`,
                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
              }}
            >
              .
            </Box>
          ))}
        </Box>
      </Typography>
    </Box>
  );
}
