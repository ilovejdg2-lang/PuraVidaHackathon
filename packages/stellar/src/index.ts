import type * as StellarSdk from "@stellar/stellar-sdk";

/**
 * Type-level anchor for the Stellar SDK.
 * Transactions and network connections are intentionally not implemented yet.
 */
export type StellarSdkTypes = typeof StellarSdk;
