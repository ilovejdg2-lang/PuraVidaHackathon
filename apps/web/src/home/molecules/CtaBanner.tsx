"use client";

import { Box, Typography } from "@mui/material";
import { typeMaskSx, maskX, birdDriftSx } from "../landingMotion";
import { gutter } from "../homeLayout";

export function CtaBanner() {
  return (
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
  );
}
