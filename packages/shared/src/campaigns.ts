import {
  moneyCmp,
  progressBasisPoints,
  progressPercentLabel,
  remainingToGoal,
  type MoneyString,
} from "./money.js";
import type { HelperSubdivision, LatamCountryCode } from "./latam-geo.js";
import type { CampaignNeedPublic } from "./materials.js";

export const campaignStatuses = [
  "draft",
  "active",
  "paused",
  "closed",
  "cancelled",
] as const;
export type CampaignStatus = (typeof campaignStatuses)[number];

export const publicCampaignStatuses = ["active", "paused", "closed"] as const;
export type PublicCampaignStatus = (typeof publicCampaignStatuses)[number];

export const escrowPrepStatuses = [
  "none",
  "preparing",
  "ready",
  "failed",
] as const;
export type EscrowPrepStatus = (typeof escrowPrepStatuses)[number];

export const beneficiaryUnits = ["people", "families"] as const;
export type BeneficiaryUnit = (typeof beneficiaryUnits)[number];

export const contributionStatuses = [
  "pending",
  "confirmed",
  "failed",
  "refunded",
] as const;
export type ContributionStatus = (typeof contributionStatuses)[number];

export const campaignStatusTransitions: Record<
  CampaignStatus,
  readonly CampaignStatus[]
> = {
  draft: ["active", "cancelled"],
  active: ["paused", "closed", "cancelled"],
  paused: ["active", "closed", "cancelled"],
  closed: [],
  cancelled: [],
};

export function canTransitionCampaignStatus(
  from: CampaignStatus,
  to: CampaignStatus,
): boolean {
  return campaignStatusTransitions[from].includes(to);
}

export function isPublicCampaignStatus(
  status: CampaignStatus,
): status is PublicCampaignStatus {
  return (publicCampaignStatuses as readonly string[]).includes(status);
}

export function acceptsDonations(input: {
  status: CampaignStatus;
  escrowStatus: EscrowPrepStatus;
}): boolean {
  return input.status === "active" && input.escrowStatus === "ready";
}

export function donationBlockReason(input: {
  status: CampaignStatus;
  escrowStatus: EscrowPrepStatus;
  /** When escrow is ready but donation_targets is missing. */
  donationAuthorized?: boolean;
}): string | null {
  if (input.status === "draft") {
    return "La campaña aún no está publicada.";
  }
  if (input.status === "paused") {
    return "La campaña está pausada y no admite aportes.";
  }
  if (input.status === "closed") {
    return "La campaña está cerrada.";
  }
  if (input.status === "cancelled") {
    return "La campaña fue cancelada.";
  }
  if (input.escrowStatus === "preparing") {
    return "El escrow aún se está preparando. La organización puede continuar o reintentar en Mis campañas → Preparar escrow.";
  }
  if (input.escrowStatus === "failed") {
    return "La preparación del escrow falló. La organización debe reintentarlo desde Mis campañas (Preparar escrow). Los aportes materiales siguen disponibles si la campaña está activa.";
  }
  if (input.escrowStatus === "none") {
    return "Falta preparar el escrow antes de recibir aportes económicos.";
  }
  if (
    acceptsDonations(input) &&
    input.donationAuthorized === false
  ) {
    return "El contrato de escrow existe, pero falta autorizar el destino de donación (billetera designada de la organización).";
  }
  if (acceptsDonations(input)) return null;
  return "La campaña no admite aportes en este momento.";
}

/** Short next-step hint for org operators facing a given escrow prep state. */
export function escrowOperatorNextStep(
  status: EscrowPrepStatus,
): string | null {
  switch (status) {
    case "none":
      return "Prepará el escrow en Stellar Testnet y vinculá el contractId C…";
    case "preparing":
      return "Completá la firma en Custodia de fondos o reconciliá si la transacción ya confirmó.";
    case "failed":
      return "Reintentá la preparación. No se crea un segundo escrow si Trustless Work ya tiene uno para esta campaña.";
    case "ready":
      return null;
  }
}

export interface CampaignProgress {
  goalAmount: MoneyString;
  raisedConfirmed: MoneyString;
  remaining: MoneyString;
  percentLabel: string;
  /** 0–100 for visual bars; does not hide overfunding in raisedConfirmed. */
  barPercent: number;
  goalReached: boolean;
  overfunded: boolean;
}

export function buildCampaignProgress(
  raisedConfirmed: MoneyString,
  goalAmount: MoneyString,
): CampaignProgress {
  const bps = progressBasisPoints(raisedConfirmed, goalAmount);
  return {
    goalAmount,
    raisedConfirmed,
    remaining: remainingToGoal(raisedConfirmed, goalAmount),
    percentLabel: progressPercentLabel(raisedConfirmed, goalAmount),
    barPercent: Math.min(100, Math.floor(bps / 100)),
    goalReached: moneyCmp(raisedConfirmed, goalAmount) >= 0,
    overfunded: moneyCmp(raisedConfirmed, goalAmount) > 0,
  };
}

export interface CampaignSummary {
  id: string;
  name: string;
  organizationId: string;
  organizationName: string;
  location: string;
  /** ISO country of the emergency; null for legacy rows. */
  countryCode: LatamCountryCode | null;
  subdivisionCode: string | null;
  subdivisionLabel: string | null;
  /** Empty = any LatAm country may help. */
  helperCountries: LatamCountryCode[];
  helperSubdivisions: HelperSubdivision[];
  /** Present only when the organizer confirmed a map point. */
  latitude: number | null;
  longitude: number | null;
  emergencySummary: string;
  status: CampaignStatus;
  escrowStatus: EscrowPrepStatus;
  goalAmount: MoneyString;
  raisedConfirmed: MoneyString;
  assetCode: "USDC";
  progress: CampaignProgress;
  acceptsDonations: boolean;
  donationBlockReason: string | null;
  updatedAt: string;
}

export interface CampaignDetail extends CampaignSummary {
  emergencyDescription: string;
  fundPurpose: string;
  beneficiaryDescription: string;
  beneficiaryCount: number | null;
  beneficiaryUnit: BeneficiaryUnit | null;
  escrowContractId: string | null;
  createdAt: string;
  createdBy: string;
  /** Dual needs (economic + material). Empty when none defined. */
  needs: CampaignNeedPublic[];
  /** Active economic need id when present (CTA Donar dinero). */
  economicNeedId: string | null;
}

export interface CreateCampaignInput {
  organizationId: string;
  name: string;
  emergencyDescription: string;
  fundPurpose: string;
  beneficiaryDescription: string;
  beneficiaryCount?: number | null;
  beneficiaryUnit?: BeneficiaryUnit | null;
  location: string;
  countryCode: LatamCountryCode;
  subdivisionCode?: string | null;
  subdivisionLabel?: string | null;
  helperCountries?: LatamCountryCode[];
  helperSubdivisions?: HelperSubdivision[];
  latitude: number;
  longitude: number;
  goalAmount: MoneyString;
}

export interface UpdateCampaignInput {
  name?: string;
  emergencyDescription?: string;
  fundPurpose?: string;
  beneficiaryDescription?: string;
  beneficiaryCount?: number | null;
  beneficiaryUnit?: BeneficiaryUnit | null;
  location?: string;
  countryCode?: LatamCountryCode | null;
  subdivisionCode?: string | null;
  subdivisionLabel?: string | null;
  helperCountries?: LatamCountryCode[];
  helperSubdivisions?: HelperSubdivision[];
  latitude?: number | null;
  longitude?: number | null;
  goalAmount?: MoneyString;
}
