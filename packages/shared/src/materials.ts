/** Material needs, pledges, and atomic availability helpers. */

export const materialNeedKinds = ["economic", "material"] as const;
export type MaterialNeedKind = (typeof materialNeedKinds)[number];

export const materialUnits = [
  "bottles",
  "packs",
  "units",
  "mattresses",
  "blankets",
  "kits",
  "liters",
  "boxes",
  "bags",
] as const;
export type MaterialUnit = (typeof materialUnits)[number];

export const needStatuses = ["active", "closed"] as const;
export type NeedStatus = (typeof needStatuses)[number];

/**
 * Visible lifecycle of a material need, aligned with the product vision
 * ("Propuesta Inicial"): pendiente → parcialmente cubierta → cubierta →
 * en compra → en tránsito → entregada. Computed from the aggregate of
 * pledges + contribution lines + distributions (see deriveNeedLifecycle).
 */
export const materialNeedLifecycleStatuses = [
  "pendiente",
  "parcialmente_cubierta",
  "cubierta",
  "en_compra",
  "en_transito",
  "entregada",
] as const;
export type MaterialNeedLifecycleStatus =
  (typeof materialNeedLifecycleStatuses)[number];

export const materialNeedLifecycleLabelsEs: Record<
  MaterialNeedLifecycleStatus,
  string
> = {
  pendiente: "Pendiente",
  parcialmente_cubierta: "Parcialmente cubierta",
  cubierta: "Cubierta",
  en_compra: "En compra",
  en_transito: "En tránsito",
  entregada: "Entregada",
};

/**
 * Derive the lifecycle of a material need from its aggregated state.
 *
 * Legacy pledge/contribution statuses are folded into the inputs:
 * - `pending_delivery` / `registered` contribute to `quantityCommitted`;
 * - `in_transit` contributes to `hasTransitPending`;
 * - `partially_received` / `received` contribute to `quantityReceived`;
 * - `cancelled` / `rechazado` are excluded from `quantityCommitted`;
 * - purchase-mode contributions still pending contribute to `hasPurchasePending`.
 */
export function deriveNeedLifecycle(input: {
  quantityRequested: string;
  /** pledged − cancelled (active reservations), across pledges + lines. */
  quantityCommitted: string;
  /** accepted by the org on pledges + received on contribution lines. */
  quantityReceived: string;
  /** handed to beneficiaries. */
  quantityDistributed: string;
  /** any purchase-mode contribution with outstanding quantity for this need. */
  hasPurchasePending?: boolean;
  /** any dropoff contribution or pledge in transit with outstanding quantity. */
  hasTransitPending?: boolean;
}): MaterialNeedLifecycleStatus {
  const requested = parseQuantity(input.quantityRequested);
  const committed = parseQuantity(input.quantityCommitted);
  const received = parseQuantity(input.quantityReceived);
  const distributed = parseQuantity(input.quantityDistributed);
  // Entregada: everything requested was received and handed over.
  if (
    requested > 0 &&
    received + 0.00005 >= requested &&
    distributed + 0.00005 >= received
  ) {
    return "entregada";
  }
  if (input.hasPurchasePending) return "en_compra";
  if (input.hasTransitPending) return "en_transito";
  if (committed + 0.00005 >= requested) return "cubierta";
  if (committed > 0) return "parcialmente_cubierta";
  return "pendiente";
}

/** Backward-compatible hint: legacy status → target lifecycle stage. */
export function legacyStatusToLifecycleHint(
  status: string,
): MaterialNeedLifecycleStatus {
  switch (status) {
    case "in_transit":
      return "en_transito";
    case "received":
    case "partially_received":
    case "distributed":
      return "cubierta";
    case "pending_delivery":
    case "registered":
    case "packaged":
      return "parcialmente_cubierta";
    case "cancelled":
    default:
      return "pendiente";
  }
}

export const materialPledgeStatuses = [
  "registered",
  "pending_delivery",
  "in_transit",
  "partially_received",
  "received",
  "cancelled",
] as const;
export type MaterialPledgeStatus = (typeof materialPledgeStatuses)[number];

export const deliveryModes = ["dropoff"] as const;
export type DeliveryMode = (typeof deliveryModes)[number];

export type QuantityString = string;

export function parseQuantity(value: string): number {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,4})?$/.test(trimmed)) {
    throw new Error("Cantidad inválida");
  }
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) throw new Error("Cantidad inválida");
  return n;
}

export function formatQuantity(value: number): QuantityString {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error("Cantidad inválida");
  }
  const rounded = Math.round(value * 10000) / 10000;
  if (Number.isInteger(rounded)) return String(rounded);
  return String(rounded);
}

export function assertPositiveQuantity(value: string): QuantityString {
  const n = parseQuantity(value);
  if (n <= 0) throw new Error("La cantidad debe ser mayor que cero");
  return formatQuantity(n);
}

/** Outstanding units still expected for a single pledge. */
export function pendingToReceive(input: {
  quantityPledged: string;
  quantityReceivedAccepted: string;
  quantityCancelled: string;
}): number {
  const pledged = parseQuantity(input.quantityPledged);
  const accepted = parseQuantity(input.quantityReceivedAccepted);
  const cancelled = parseQuantity(input.quantityCancelled);
  const pending = pledged - accepted - cancelled;
  if (pending < -0.00005) {
    throw new Error("Estado de compromiso inconsistente");
  }
  return Math.max(0, Math.round(pending * 10000) / 10000);
}

/**
 * available_for_new = requested - accepted - outstanding
 * where outstanding = pledged - cancelled - accepted (per pledge, summed).
 * Equivalent: requested - sum(pledged - cancelled).
 */
export function availableForNewPledges(input: {
  quantityRequested: string;
  pledges: Array<{
    quantityPledged: string;
    quantityReceivedAccepted: string;
    quantityCancelled: string;
  }>;
}): number {
  const requested = parseQuantity(input.quantityRequested);
  let reserved = 0;
  for (const pledge of input.pledges) {
    const pledged = parseQuantity(pledge.quantityPledged);
    const cancelled = parseQuantity(pledge.quantityCancelled);
    reserved += pledged - cancelled;
  }
  const available = requested - reserved;
  return Math.max(0, Math.round(available * 10000) / 10000);
}

export function materialCoverage(input: {
  quantityRequested: string;
  /** Units already handed to beneficiaries. Does not change availability. */
  quantityDistributed?: string;
  pledges: Array<{
    quantityPledged: string;
    quantityReceivedAccepted: string;
    quantityCancelled: string;
  }>;
}): {
  requested: QuantityString;
  committed: QuantityString;
  received: QuantityString;
  remainingForNew: QuantityString;
  outstanding: QuantityString;
  distributed: QuantityString;
} {
  const requested = parseQuantity(input.quantityRequested);
  let committed = 0;
  let received = 0;
  let outstanding = 0;
  for (const pledge of input.pledges) {
    const pledged = parseQuantity(pledge.quantityPledged);
    const accepted = parseQuantity(pledge.quantityReceivedAccepted);
    const cancelled = parseQuantity(pledge.quantityCancelled);
    committed += pledged - cancelled;
    received += accepted;
    outstanding += pendingToReceive(pledge);
  }
  const remaining = availableForNewPledges(input);
  const distributed = parseQuantity(input.quantityDistributed ?? "0");
  return {
    requested: formatQuantity(requested),
    committed: formatQuantity(Math.round(committed * 10000) / 10000),
    received: formatQuantity(Math.round(received * 10000) / 10000),
    remainingForNew: formatQuantity(remaining),
    outstanding: formatQuantity(Math.round(outstanding * 10000) / 10000),
    distributed: formatQuantity(Math.round(distributed * 10000) / 10000),
  };
}

/** Apply org receive: accept qty, optionally cancel remainder. */
export function applyPartialReceive(input: {
  quantityPledged: string;
  quantityReceivedAccepted: string;
  quantityCancelled: string;
  acceptQuantity: string;
  cancelRemainder: boolean;
}): {
  quantityReceivedAccepted: QuantityString;
  quantityCancelled: QuantityString;
  status: MaterialPledgeStatus;
  acceptedDelta: number;
  cancelledDelta: number;
} {
  const pending = pendingToReceive(input);
  const accept = parseQuantity(input.acceptQuantity);
  if (accept <= 0) throw new Error("La cantidad aceptada debe ser mayor que cero");
  if (accept > pending + 0.00005) {
    throw new Error("No se puede aceptar más de lo pendiente de recibir");
  }
  const acceptedBefore = parseQuantity(input.quantityReceivedAccepted);
  const cancelledBefore = parseQuantity(input.quantityCancelled);
  const newAccepted = acceptedBefore + accept;
  let cancelledDelta = 0;
  if (input.cancelRemainder) {
    cancelledDelta = Math.round((pending - accept) * 10000) / 10000;
  }
  const newCancelled = cancelledBefore + cancelledDelta;
  const stillPending =
    parseQuantity(input.quantityPledged) - newAccepted - newCancelled;
  let status: MaterialPledgeStatus;
  if (stillPending <= 0.00005 && newAccepted > 0) {
    status = "received";
  } else if (newAccepted > 0) {
    status = "partially_received";
  } else {
    status = "cancelled";
  }
  return {
    quantityReceivedAccepted: formatQuantity(
      Math.round(newAccepted * 10000) / 10000,
    ),
    quantityCancelled: formatQuantity(
      Math.round(newCancelled * 10000) / 10000,
    ),
    status,
    acceptedDelta: accept,
    cancelledDelta,
  };
}

export const materialUnitLabelsEs: Record<MaterialUnit, string> = {
  bottles: "botellas",
  packs: "paquetes",
  units: "unidades",
  mattresses: "colchonetas",
  blankets: "cobijas",
  kits: "kits",
  liters: "litros",
  boxes: "cajas",
  bags: "bolsas",
};

export interface CampaignNeedPublic {
  id: string;
  campaignId: string;
  kind: MaterialNeedKind;
  title: string;
  description: string;
  itemLabel: string | null;
  presentation: string | null;
  unit: MaterialUnit | null;
  quantityRequested: QuantityString | null;
  amountRequested: string | null;
  assetCode: "USDC" | null;
  priority: number;
  instructions: string;
  status: NeedStatus;
  /** Material-only lifecycle stage; null for economic needs. */
  lifecycleStatus: MaterialNeedLifecycleStatus | null;
  coverage: {
    requested: QuantityString;
    committed: QuantityString;
    received: QuantityString;
    remainingForNew: QuantityString;
    outstanding: QuantityString;
    distributed: QuantityString;
  } | null;
}

export interface MaterialPledgeSummary {
  id: string;
  needId: string;
  campaignId: string;
  campaignName: string;
  organizationName: string;
  itemLabel: string;
  unit: MaterialUnit;
  quantityPledged: QuantityString;
  quantityReceivedAccepted: QuantityString;
  quantityCancelled: QuantityString;
  pendingToReceive: QuantityString;
  status: MaterialPledgeStatus;
  deliveryMode: DeliveryMode;
  characteristics: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MaterialPledgeEvent {
  id: number;
  pledgeId: string;
  actor: string | null;
  fromStatus: MaterialPledgeStatus | null;
  toStatus: MaterialPledgeStatus;
  quantityDelta: QuantityString | null;
  note: string;
  occurredAt: string;
}

export interface MaterialPledgeDetail extends MaterialPledgeSummary {
  instructions: string;
  /** Present only for the donor or org operator. */
  contactName?: string | null;
  contactPhone?: string | null;
  contactNote?: string | null;
  events: MaterialPledgeEvent[];
}

export interface CreateMaterialPledgeInput {
  needId: string;
  quantity: QuantityString;
  characteristics?: string;
  contactName?: string;
  contactPhone?: string;
  contactNote?: string;
  idempotencyKey: string;
}

export interface ReceiveMaterialPledgeInput {
  acceptQuantity: QuantityString;
  cancelRemainder: boolean;
  note?: string;
}

/** Crockford-like alphabet: no 0/O/1/I so labels stay readable. */
export const PUBLIC_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const PUBLIC_CODE_BODY = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;
const PUBLIC_CODE_PATTERN =
  /^(PV|PK)-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;

export type PublicCodePrefix = "PV" | "PK";

export function normalizePublicCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function isPublicCode(raw: string): boolean {
  return PUBLIC_CODE_PATTERN.test(normalizePublicCode(raw));
}

export function publicCodePrefix(raw: string): PublicCodePrefix | null {
  const normalized = normalizePublicCode(raw);
  if (!isPublicCode(normalized)) return null;
  return normalized.startsWith("PV-") ? "PV" : "PK";
}

export function formatPublicCode(
  prefix: PublicCodePrefix,
  symbols: string,
): string {
  const body = symbols.trim().toUpperCase();
  if (!PUBLIC_CODE_BODY.test(body)) {
    throw new Error("Código público inválido");
  }
  return `${prefix}-${body.slice(0, 4)}-${body.slice(4)}`;
}

/** Maps 8 bytes onto the public alphabet. Modulo bias is acceptable for labels. */
export function publicCodeFromBytes(
  prefix: PublicCodePrefix,
  bytes: Uint8Array,
): string {
  if (bytes.length < 8) {
    throw new Error("Entropía insuficiente para el código");
  }
  let symbols = "";
  for (let i = 0; i < 8; i += 1) {
    symbols += PUBLIC_CODE_ALPHABET[bytes[i]! % PUBLIC_CODE_ALPHABET.length];
  }
  return formatPublicCode(prefix, symbols);
}

export const materialContributionStatuses = [
  "registered",
  "packaged",
  "in_transit",
  "partially_received",
  "received",
  "distributed",
  "cancelled",
] as const;
export type MaterialContributionStatus =
  (typeof materialContributionStatuses)[number];

export const packageStatuses = [
  "labeled",
  "in_transit",
  "partially_received",
  "received",
  "distributed",
] as const;
export type PackageStatus = (typeof packageStatuses)[number];

export const pointKinds = ["dropoff", "purchase"] as const;
export type PointKind = (typeof pointKinds)[number];

export const contributionDeliveryModes = ["dropoff", "purchase"] as const;
export type ContributionDeliveryMode =
  (typeof contributionDeliveryModes)[number];

export function assertContributionLines(input: {
  lines: Array<{ needId: string; quantity: string }>;
  availability: Array<{ needId: string; remaining: string }>;
}): Array<{ needId: string; quantity: QuantityString }> {
  if (input.lines.length === 0) {
    throw new Error("El aporte debe incluir al menos un ítem");
  }
  const seen = new Set<string>();
  const result: Array<{ needId: string; quantity: QuantityString }> = [];
  for (const line of input.lines) {
    if (seen.has(line.needId)) {
      throw new Error("La necesidad está repetida en el aporte");
    }
    seen.add(line.needId);
    const quantity = assertPositiveQuantity(line.quantity);
    const slot = input.availability.find((row) => row.needId === line.needId);
    if (!slot) throw new Error("Necesidad material no disponible");
    if (parseQuantity(quantity) > parseQuantity(slot.remaining) + 0.00005) {
      throw new Error("La cantidad supera lo disponible para nuevos aportes");
    }
    result.push({ needId: line.needId, quantity });
  }
  return result;
}

export function assertPackagingPlan(input: {
  lines: Array<{ id: string; quantity: string; alreadyPackaged: string }>;
  packages: Array<{ contents: Array<{ lineId: string; quantity: string }> }>;
}): void {
  if (input.packages.length === 0) {
    throw new Error("Indicá al menos un paquete");
  }
  const remaining = new Map<string, number>();
  for (const line of input.lines) {
    const left =
      parseQuantity(line.quantity) - parseQuantity(line.alreadyPackaged);
    remaining.set(line.id, Math.round(left * 10000) / 10000);
  }
  for (const pkg of input.packages) {
    if (pkg.contents.length === 0) {
      throw new Error("El paquete no tiene contenido");
    }
    const seen = new Set<string>();
    for (const content of pkg.contents) {
      if (seen.has(content.lineId)) {
        throw new Error("El ítem está repetido en el paquete");
      }
      seen.add(content.lineId);
      const qty = parseQuantity(assertPositiveQuantity(content.quantity));
      const left = remaining.get(content.lineId);
      if (left === undefined) {
        throw new Error("El ítem no pertenece al aporte");
      }
      if (qty > left + 0.00005) {
        throw new Error(
          "La cantidad del paquete supera lo pendiente de etiquetar",
        );
      }
      remaining.set(content.lineId, Math.round((left - qty) * 10000) / 10000);
    }
  }
}

export function applyPackageAccept(input: {
  quantity: string;
  quantityAccepted: string;
  acceptQuantity: string;
}): { quantityAccepted: QuantityString; acceptedDelta: number } {
  const total = parseQuantity(input.quantity);
  const already = parseQuantity(input.quantityAccepted);
  const accept = parseQuantity(input.acceptQuantity);
  const pending = Math.round((total - already) * 10000) / 10000;
  if (accept <= 0) {
    throw new Error("La cantidad aceptada debe ser mayor que cero");
  }
  if (accept > pending + 0.00005) {
    throw new Error("No se puede aceptar más de lo pendiente del paquete");
  }
  return {
    quantityAccepted: formatQuantity(
      Math.round((already + accept) * 10000) / 10000,
    ),
    acceptedDelta: accept,
  };
}

export function assertDistributable(input: {
  quantityReceived: string;
  quantityDistributed: string;
  quantity: string;
}): QuantityString {
  const received = parseQuantity(input.quantityReceived);
  const distributed = parseQuantity(input.quantityDistributed);
  const quantity = assertPositiveQuantity(input.quantity);
  const available = Math.round((received - distributed) * 10000) / 10000;
  if (parseQuantity(quantity) > available + 0.00005) {
    throw new Error("No se puede distribuir más de lo recibido");
  }
  return quantity;
}

export interface MaterialPointPublic {
  id: string;
  campaignId: string;
  kind: PointKind;
  name: string;
  address: string;
  instructions: string;
  demo: boolean;
}

export interface MaterialContributionLineView {
  id: string;
  needId: string;
  itemLabel: string;
  unit: MaterialUnit;
  quantity: QuantityString;
  quantityReceived: QuantityString;
  quantityCancelled: QuantityString;
  quantityPackaged: QuantityString;
  characteristics: string | null;
}

export interface MaterialPackageContentView {
  id: string;
  lineId: string;
  itemLabel: string;
  unit: MaterialUnit;
  quantity: QuantityString;
  quantityAccepted: QuantityString;
}

export interface MaterialPackageView {
  id: string;
  publicCode: string;
  status: PackageStatus;
  contents: MaterialPackageContentView[];
}

export interface MaterialFlowEvent {
  id: number;
  kind: string;
  fromStatus: string | null;
  toStatus: string | null;
  note: string;
  occurredAt: string;
}

export interface MaterialContributionSummary {
  id: string;
  publicCode: string;
  campaignId: string;
  campaignName: string;
  organizationName: string;
  status: MaterialContributionStatus;
  deliveryMode: ContributionDeliveryMode;
  itemCount: number;
  demo: boolean;
  createdAt: string;
}

export interface MaterialContributionDetail extends MaterialContributionSummary {
  point: MaterialPointPublic | null;
  lines: MaterialContributionLineView[];
  packages: MaterialPackageView[];
  events: MaterialFlowEvent[];
  updatedAt: string;
  contactName?: string | null;
  contactPhone?: string | null;
  contactNote?: string | null;
}

export interface MaterialCodeLookup {
  kind: "contribution" | "package";
  publicCode: string;
  campaignId: string;
  campaignName: string;
  status: string;
  demo: boolean;
  lines: Array<{
    itemLabel: string;
    unit: MaterialUnit;
    quantity: QuantityString;
    quantityAccepted: QuantityString;
  }>;
}

export interface MaterialChatMessage {
  id: number;
  authorUserId: string;
  body: string;
  createdAt: string;
  mine: boolean;
}

export interface MaterialChatThread {
  threadId: string;
  contributionId: string;
  messages: MaterialChatMessage[];
}

export interface MaterialDistributionResult {
  id: string;
  campaignId: string;
  needId: string;
  quantity: QuantityString;
  demo: boolean;
  createdAt: string;
}
