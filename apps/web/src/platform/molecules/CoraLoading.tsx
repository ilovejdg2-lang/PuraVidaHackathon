"use client";

import { Box, Typography } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";

export const CORA_LOADING = {
  campaigns: "Buscando campañas…",
  map: "Cargando mapa…",
  account: "Consultando tu cuenta…",
  donations: "Consultando tus donaciones…",
  info: "Cargando información…",
} as const;

export type CoraLoadingMessage = (typeof CORA_LOADING)[keyof typeof CORA_LOADING];

const hoverSx = {
  "@keyframes coraHover": {
    "0%, 100%": { transform: "translate3d(0, 0, 0) rotate(-1.5deg)" },
    "50%": { transform: "translate3d(0, -7px, 0) rotate(1.5deg)" },
  },
  animation: "coraHover 2.8s ease-in-out infinite",
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
} as const;

export function CoraLoading({
  message,
  size = "inline",
  sx,
}: {
  message: CoraLoadingMessage;
  size?: "inline" | "page";
  sx?: SxProps<Theme>;
}) {
  const page = size === "page";
  return (
    <Box sx={sx}>
      <Box
        role="status"
        aria-live="polite"
        aria-atomic="true"
        sx={{
          display: "flex",
          flexDirection: page ? "column" : "row",
          alignItems: "center",
          justifyContent: page ? "center" : "flex-start",
          gap: page ? 1.5 : 1.25,
          py: page ? 2 : 1,
          textAlign: page ? "center" : "left",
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
            width: page ? 72 : 44,
            height: "auto",
            flexShrink: 0,
            ...hoverSx,
          }}
        />
        <Typography sx={{ fontWeight: 600, fontSize: page ? 16 : 15 }}>{message}</Typography>
      </Box>
    </Box>
  );
}

export function CoraLoadingFallback({ message }: { message: CoraLoadingMessage }) {
  return (
    <Box component="main" sx={{ minHeight: "40vh", bgcolor: "background.paper", px: 3, py: 6 }}>
      <CoraLoading message={message} size="page" />
    </Box>
  );
}
