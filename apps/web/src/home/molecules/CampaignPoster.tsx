"use client";

import { Box, Button, Typography } from "@mui/material";
import Link from "next/link";
import type { CampaignSummary } from "@humanitarian-platform/shared";
import { statusLabel } from "../../campaigns/labels";

/** Bandas del frame 5:14 que el generador MUI todavía no expone como claves de paleta. */
export const CARD_BANDS = ["primary.main", "#DEDACB", "#E5CFBE"] as const;

export function CampaignPoster({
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
