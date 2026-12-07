"use client";

import { Box, Typography } from "@mui/material";
import { bandShiftSx, birdQuietSx } from "../landingMotion";
import { gutter } from "../homeLayout";

export function MissionStrip() {
  return (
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
  );
}
