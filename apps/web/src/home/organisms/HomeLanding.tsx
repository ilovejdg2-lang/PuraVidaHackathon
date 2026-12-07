"use client";

import { useEffect, useState } from "react";
import { Box } from "@mui/material";
import type { CampaignSummary } from "@humanitarian-platform/shared";
import { CampaignApiError, listCampaigns } from "../../campaigns/api";
import { SiteFooter } from "../../platform/organisms/SiteFooter";
import { SiteHeader } from "../../platform/organisms/SiteHeader";
import { Hero } from "./Hero";
import { MissionStrip } from "../molecules/MissionStrip";
import { ActiveCampaigns } from "./ActiveCampaigns";
import { HelpSection } from "./HelpSection";
import { ContributeCards } from "../molecules/ContributeCards";
import { CtaBanner } from "../molecules/CtaBanner";
import { landingMotionRootSx } from "../landingMotion";

export function HomeLanding() {
  const [campaigns, setCampaigns] = useState<CampaignSummary[] | null>(null);
  const [error, setError] = useState("");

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

  const example = campaigns?.[0];
  const donateHref = example ? `/campanas/${example.id}/donar` : "/campanas";
  const materialHref = example ? `/campanas/${example.id}/aportar` : "/campanas";

  return (
    <Box sx={{ bgcolor: "background.paper", color: "text.primary", ...landingMotionRootSx }}>
      <SiteHeader />
      <Hero />
      <MissionStrip />
      <ActiveCampaigns campaigns={campaigns} error={error} />
      <HelpSection campaigns={campaigns} />
      <ContributeCards donateHref={donateHref} materialHref={materialHref} />
      <CtaBanner />
      <SiteFooter />
    </Box>
  );
}
