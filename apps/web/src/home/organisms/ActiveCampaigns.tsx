"use client";

import { Alert, Box, Button, Typography } from "@mui/material";
import Link from "next/link";
import type { CampaignSummary } from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../platform/molecules/CoraLoading";
import { CampaignPoster, CARD_BANDS } from "../molecules/CampaignPoster";
import { typeMaskSx, maskY } from "../landingMotion";
import { gutter } from "../homeLayout";

export type ActiveCampaignsProps = {
  campaigns: CampaignSummary[] | null;
  error: string;
};

export function ActiveCampaigns({ campaigns, error }: ActiveCampaignsProps) {
  return (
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
  );
}
