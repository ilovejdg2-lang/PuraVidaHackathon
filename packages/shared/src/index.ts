import type { GeoMailPrefs } from "./geo-mail.js";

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
  /** E.164-ish or local phone; null until progressive contact is saved. */
  phone: string | null;
  /** City or free-text address line. */
  addressCity: string | null;
  /** ISO 3166-1 alpha-2 from the LatAm catalog; null until set. */
  countryCode: string | null;
  /** Email alerts for published campaigns in chosen countries or subdivisions. */
  geoPrefs: GeoMailPrefs;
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
export * from "./materials.js";
export * from "./explorer.js";
export * from "./transparency.js";
export * from "./postgres.js";
export * from "./latam-geo.js";
export * from "./geo-mail.js";
export * from "./qr-label.js";
export * from "./trustless-work.js";
export * from "./authjs-profile-id.js";
