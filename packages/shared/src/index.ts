export const organizationKinds = [
  "authority",
  "ngo",
  "shelter",
  "association",
  "supplier",
] as const;
export type OrganizationKind = (typeof organizationKinds)[number];
export type Action =
  | "validateEmergency"
  | "reportNeed"
  | "assignSupplier"
  | "deliver"
  | "receive"
  | "approve"
  | "manageCampaign";
export interface Membership {
  organizationId: string;
  kind: OrganizationKind;
  role: "operator" | "viewer";
  capabilities: Action[];
}
export interface ActorProfile {
  id: string;
  platformAdmin: boolean;
  canDonate: boolean;
  memberships: Membership[];
  wallets: {
    id: string;
    address: string;
    network: "testnet";
    verifiedAt: string;
  }[];
}
export interface ResourceScope {
  responsibleOrg?: string;
  reportingOrg?: string;
  supplierOrg?: string;
  receivingOrg?: string;
  deliveryAuthor?: string;
}
export interface WalletChallenge {
  id: string;
  message: string;
  expiresAt: string;
}

export * from "./money.js";
export * from "./campaigns.js";
export * from "./explorer.js";
export * from "./transparency.js";
export * from "./postgres.js";
