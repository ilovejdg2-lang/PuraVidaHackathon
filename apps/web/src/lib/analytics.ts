"use client";

import posthog from "posthog-js";

/**
 * Thin, event-name-consistent wrapper around PostHog capture.
 * No-ops when PostHog was never initialized (no project token).
 * Keeps event names in one place so the web app and the metrics doc agree.
 *
 * The token is read inside `capture` (not at module scope) so the no-op guard
 * reflects the current environment and stays unit-testable.
 */
function capture(event: string, properties?: Record<string, unknown>) {
  const enabled = Boolean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN);
  if (!enabled || typeof window === "undefined") return;
  try {
    posthog.capture(event, properties);
  } catch (error) {
    // Jidoka: never let analytics break the UI, but keep the signal visible.
    console.warn(`[posthog] capture "${event}" failed`, error);
  }
}

export const analytics = {
  campaignListView: () => capture("campaign_list_view"),
  campaignDetailView: (properties: { campaignId: string }) =>
    capture("campaign_detail_view", properties),
  campaignCtaAportar: (properties: { campaignId: string }) =>
    capture("campaign_detail_cta_aportar", properties),
  donationStart: (properties: { campaignId: string }) =>
    capture("donation_start", properties),
  donationSubmit: (properties: { campaignId: string }) =>
    capture("donation_submit", properties),
  donationSuccess: (properties: { campaignId: string; amount?: string }) =>
    capture("donation_success", properties),
  donationFail: (properties: { campaignId: string; reason?: string }) =>
    capture("donation_fail", properties),
  orgOnboardingStart: () => capture("org_onboarding_start"),
  orgOnboardingComplete: () => capture("org_onboarding_complete"),
  orgCampaignCreate: () => capture("org_campaign_create"),
  orgEvidenceUpload: () => capture("org_evidence_upload"),
  transparenciaView: () => capture("transparencia_view"),
  escrowView: () => capture("escrow_view"),
  mapaView: () => capture("mapa_view"),
  walletReject: () => capture("wallet_reject"),
  walletWrongNetwork: () => capture("wallet_wrong_network"),
  walletInsufficientFee: () => capture("wallet_insufficient_fee"),
};
