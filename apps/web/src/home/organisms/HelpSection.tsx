"use client";

import { Box, Button, Typography } from "@mui/material";
import Link from "next/link";
import type { CampaignSummary } from "@humanitarian-platform/shared";
import { EmergenciesMap } from "../../map/organisms/EmergenciesMap";
import { typeMaskSx, maskSoft, maskY, drawLine } from "../landingMotion";
import { gutter } from "../homeLayout";

const NO_CAMPAIGNS: CampaignSummary[] = [];

export type HelpSectionProps = {
  campaigns: CampaignSummary[] | null;
};

export function HelpSection({ campaigns }: HelpSectionProps) {
  return (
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
  );
}
