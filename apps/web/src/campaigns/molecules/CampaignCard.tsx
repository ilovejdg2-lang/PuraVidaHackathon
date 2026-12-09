"use client";

import type { CampaignSummary } from "@humanitarian-platform/shared";
import {
  Box,
  Button,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { statusLabel } from "../labels";

export function CampaignCard({ campaign }: { campaign: CampaignSummary }) {
  return (
    <Paper
      component="article"
      variant="outlined"
      sx={{ p: 2.5, height: "100%", display: "flex", flexDirection: "column" }}
    >
      <Stack spacing={1.5} sx={{ flex: 1 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            gap: 1,
            alignItems: "flex-start",
          }}
        >
          <Typography variant="h6" component="h2">
            {campaign.name}
          </Typography>
          <Chip size="small" label={statusLabel(campaign.status)} />
        </Box>
        <Typography variant="body2" color="text.secondary">
          {campaign.organizationName} · {campaign.location}
          {campaign.countryCode ? ` · ${campaign.countryCode}` : ""}
          {campaign.subdivisionLabel ? ` (${campaign.subdivisionLabel})` : ""}
        </Typography>
        <Typography variant="body2">{campaign.emergencySummary}</Typography>
        <Box>
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            {campaign.raisedConfirmed} / {campaign.goalAmount}{" "}
            {campaign.assetCode} · {campaign.progress.percentLabel}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={campaign.progress.barPercent}
            aria-label={`Progreso ${campaign.progress.percentLabel}`}
          />
        </Box>
        <Box sx={{ mt: "auto", pt: 1 }}>
          <Button
            component={Link}
            href={`/campanas/${campaign.id}`}
            variant="contained"
            fullWidth
            sx={{ minHeight: 44 }}
          >
            Ver campaña
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
