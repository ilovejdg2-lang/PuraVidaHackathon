// Trustless Work Core API v2 inputs + Stellar address/amount validation.
// Shared by Nest API (escrow / donations) — not used by the Next.js app.

export const USDC_ISSUER =
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

export type DeployInput = {
  campaignId: string;
  title: string;
  description: string;
  amount: string;
  signer: string;
  admin: string;
  approver: string;
  releaseSigner: string;
  disputeResolver: string;
  platform: string;
  /** Platform fee override in basis points (10000 = 100%). Defaults to 0. */
  platformFeeBps?: number;
};

export type FundInput = { contractId: string; signer: string; amount: string };

/** Validate a basis-points figure (0..10000) for a platform fee. */
export function assertBasisPoints(value: number): number {
  if (!Number.isInteger(value) || value < 0 || value > 10000) {
    throw new Error('La comisión debe ser un entero entre 0 y 10000 puntos básicos.');
  }
  return value;
}

/** Compute a platform fee amount in asset units from a base amount and basis points. */
export function feeFromBasisPoints(amountValue: number, bps: number): number {
  return Math.round(amountValue * assertBasisPoints(bps)) / 10000;
}

export function address(value: unknown, prefix: "G" | "C" = "G"): string {
  if (
    typeof value !== "string" ||
    !new RegExp(`^${prefix}[A-Z2-7]{55}$`).test(value)
  ) {
    throw new Error(`Se requiere una dirección Stellar ${prefix} válida.`);
  }
  return value;
}

export function amount(value: unknown): number {
  if (
    typeof value !== "string" ||
    !/^(?:0|[1-9]\d*)(?:\.\d{1,7})?$/.test(value)
  ) {
    throw new Error("El monto debe ser un decimal positivo con máximo 7 decimales.");
  }
  const [whole, fraction = ""] = value.split(".");
  const stroops =
    BigInt(whole) * BigInt(10_000_000) + BigInt(fraction.padEnd(7, "0"));
  const parsed = Number(value);
  if (
    stroops <= BigInt(0) ||
    stroops > BigInt(Number.MAX_SAFE_INTEGER) ||
    !Number.isFinite(parsed) ||
    BigInt(parsed.toFixed(7).replace(".", "")) !== stroops
  ) {
    throw new Error("El monto está fuera del rango seguro para USDC.");
  }
  return parsed;
}

function text(value: unknown, label: string, max = 200): string {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new Error(`${label} es obligatorio (máximo ${max} caracteres).`);
  }
  return value.trim();
}

export function deployPayload(input: DeployInput) {
  const signer = address(input.signer);
  const admin = address(input.admin);
  const approver = address(input.approver);
  const releaseSigner = address(input.releaseSigner);
  const disputeResolver = address(input.disputeResolver);
  const platform = address(input.platform);
  if (
    admin === signer ||
    [approver, releaseSigner, disputeResolver, platform].includes(admin)
  ) {
    throw new Error("El administrador debe tener una billetera diferente de los demás roles.");
  }
  if ([signer, approver, releaseSigner, platform].includes(disputeResolver)) {
    throw new Error("El responsable de disputas debe ser independiente de los demás roles.");
  }
  if (signer === approver || signer === releaseSigner) {
    throw new Error("La organización beneficiaria no puede aprobar ni liberar sus propios fondos.");
  }
  return {
    signer,
    engagementId: text(input.campaignId, "El identificador de campaña", 100),
    title: text(input.title, "El título"),
    description: text(input.description, "La descripción", 1000),
    amount: amount(input.amount),
    platformFee: feeFromBasisPoints(amount(input.amount), input.platformFeeBps ?? 0),
    roles: {
      admin,
      serviceProviders: [signer],
      receiver: signer,
      approvers: [approver],
      releaseSigners: [releaseSigner],
      disputeResolvers: [disputeResolver],
      platform,
    },
    milestones: [
      { description: "Entrega documentada y verificada", status: "pending", approvalsTarget: 1 },
    ],
    trustline: { symbol: "USDC", address: USDC_ISSUER },
  };
}

export function fundPayload(input: FundInput) {
  return {
    contractId: address(input.contractId, "C"),
    signer: address(input.signer),
    amount: amount(input.amount),
  };
}
