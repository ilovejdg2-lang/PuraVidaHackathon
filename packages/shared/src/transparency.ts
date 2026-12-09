import {
  addMoney,
  formatMoney,
  moneyCmp,
  parseMoney,
  subMoney,
  type MoneyString,
} from "./money.js";
import { buildCampaignProgress, type CampaignProgress } from "./campaigns.js";

export const movementTypes = [
  "donation_custody",
  "disbursement",
  "refund",
] as const;
export type MovementType = (typeof movementTypes)[number];

export const movementStatuses = [
  "pending",
  "confirmed",
  "failed",
  "refunded",
  "rejected",
  "submitted",
  "in_review",
  "approved",
  "requested",
] as const;
export type MovementStatus = (typeof movementStatuses)[number];

export const disbursementStatuses = [
  "requested",
  "in_review",
  "approved",
  "rejected",
  "submitted",
  "confirmed",
  "failed",
] as const;
export type DisbursementStatus = (typeof disbursementStatuses)[number];

export const disbursementTransitions: Record<
  DisbursementStatus,
  readonly DisbursementStatus[]
> = {
  requested: ["in_review", "rejected"],
  in_review: ["approved", "rejected"],
  approved: ["submitted", "rejected"],
  rejected: [],
  submitted: ["confirmed", "failed"],
  confirmed: [],
  failed: ["submitted"],
};

export function canTransitionDisbursement(
  from: DisbursementStatus,
  to: DisbursementStatus,
): boolean {
  return disbursementTransitions[from].includes(to);
}

export type SyncStatus = "ok" | "stale" | "error" | "local_only";

export interface TransparencyMaterialItem {
  needId: string;
  title: string;
  itemLabel: string;
  unit: string;
  requested: string;
  committed: string;
  received: string;
  remaining: string;
  distributed: string;
}

export interface TransparencyImpact {
  /** Desembolsos confirmados (pagados on-chain) registrados para la campaña. */
  disbursementsConfirmed: number;
  /** De esos pagos, los destinados a un proveedor/org verificada. */
  suppliersPaid: number;
  /** Evidencias con revisión aprobada para la campaña. */
  evidencesApproved: number;
}

export interface TransparencyMetrics {
  raisedConfirmed: MoneyString;
  inCustody: MoneyString;
  disbursedConfirmed: MoneyString;
  refundedConfirmed: MoneyString;
  goalAmount: MoneyString;
  progress: CampaignProgress;
  assetCode: "USDC";
  network: "testnet";
  /** Raised is historical; custody falls when funds are disbursed. */
  definitions: {
    raisedConfirmed: string;
    inCustody: string;
    disbursedConfirmed: string;
  };
  /** Métricas de impacto humanitario, no financieras. */
  impact: TransparencyImpact;
}

export function buildTransparencyMetrics(input: {
  raisedConfirmed: MoneyString;
  disbursedConfirmed: MoneyString;
  refundedConfirmed: MoneyString;
  goalAmount: MoneyString;
  impact?: Partial<TransparencyImpact>;
}): TransparencyMetrics {
  const raised = formatMoney(parseMoney(input.raisedConfirmed));
  const disbursed = formatMoney(parseMoney(input.disbursedConfirmed));
  const refunded = formatMoney(parseMoney(input.refundedConfirmed));
  const custodyUnits =
    parseMoney(raised) - parseMoney(disbursed) - parseMoney(refunded);
  const inCustody = formatMoney(custodyUnits > 0n ? custodyUnits : 0n);
  return {
    raisedConfirmed: raised,
    inCustody,
    disbursedConfirmed: disbursed,
    refundedConfirmed: refunded,
    goalAmount: input.goalAmount,
    progress: buildCampaignProgress(raised, input.goalAmount),
    assetCode: "USDC",
    network: "testnet",
    definitions: {
      raisedConfirmed:
        "Suma de aportes confirmados en Testnet vinculados a la campaña. No baja al desembolsar.",
      inCustody:
        "Recaudación confirmada menos desembolsos y devoluciones confirmadas, según el registro local.",
      disbursedConfirmed:
        "Suma de desembolsos con transacción confirmada. No se ejecuta desde esta pantalla.",
    },
    impact: {
      disbursementsConfirmed: input.impact?.disbursementsConfirmed ?? 0,
      suppliersPaid: input.impact?.suppliersPaid ?? 0,
      evidencesApproved: input.impact?.evidencesApproved ?? 0,
    },
  };
}

export function assertCustodyAllowsDisbursement(
  raisedConfirmed: MoneyString,
  disbursedConfirmed: MoneyString,
  refundedConfirmed: MoneyString,
  nextAmount: MoneyString,
): void {
  const metrics = buildTransparencyMetrics({
    raisedConfirmed,
    disbursedConfirmed,
    refundedConfirmed,
    goalAmount: addMoney(raisedConfirmed, "1"),
  });
  if (moneyCmp(nextAmount, metrics.inCustody) > 0) {
    throw new Error("El monto supera los fondos en custodia registrados");
  }
}

export function remainingCustodyAfter(
  raisedConfirmed: MoneyString,
  disbursedConfirmed: MoneyString,
  refundedConfirmed: MoneyString,
): MoneyString {
  return buildTransparencyMetrics({
    raisedConfirmed,
    disbursedConfirmed,
    refundedConfirmed,
    goalAmount: raisedConfirmed,
  }).inCustody;
}

export { subMoney };
