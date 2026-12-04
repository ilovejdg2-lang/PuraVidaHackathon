import {
  moneyCmp,
  progressBasisPoints,
  progressPercentLabel,
  remainingToGoal,
  type MoneyString,
} from "./money.js";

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
}): string | null {
  if (acceptsDonations(input)) return null;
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
    return "El escrow aún se está preparando.";
  }
  if (input.escrowStatus === "failed") {
    return "La preparación del escrow falló. La organización debe reintentarlo.";
  }
  if (input.escrowStatus === "none") {
    return "Falta preparar el escrow antes de recibir aportes.";
  }
  return "La campaña no admite aportes en este momento.";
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
  goalAmount?: MoneyString;
}
