/**
 * Puerto (port) del contexto Donations.
 *
 * Define las operaciones de acceso a datos que el dominio (DonationsService)
 * necesita, sin exponer `pg` en crudo. La implementación concreta vive en
 * `postgres.repository.ts` (adapter Postgres).
 *
 * La transacción sigue siendo `IdentityDatabase.transaction`; el adapter la
 * usa internamente y expone un `DonationsTx` tipado para las operaciones
 * que se ejecutan dentro de una transacción.
 */

export type ContributionStatus = 'pending' | 'confirmed' | 'failed' | 'refunded';

/** Fila cruda de `resq.campaign_contributions` (sin joins). */
export interface CampaignContribution {
  id: string;
  campaign_id: string;
  wallet_id: string;
  amount: string;
  escrow_contract_id: string;
  status: string;
  tx_hash: string | null;
  unsigned_xdr: string;
  inner_hash: string;
}

/** Fila de `resq.donation_targets` con los campos que el dominio valida. */
export interface TargetRow {
  name: string;
  organization_name: string;
  status: 'active';
  escrow_status: 'ready';
  escrow_contract_id: string;
  organization_status: string;
}

/** Proyección de un donativo con joins (campaign/organization/wallet). */
export interface Attempt {
  id: string;
  campaignId: string;
  campaign: string;
  organization: string;
  contractId: string;
  address: string;
  amount: string;
  status: ContributionStatus;
  hash: string | null;
  createdAt: Date;
  confirmedAt: Date | null;
  ledger: string | null;
}

/** Operaciones de acceso a datos disponibles dentro de una transacción. */
export interface DonationsTx {
  isProfileActive(user: string): Promise<boolean>;
  getWalletByAddress(
    user: string,
    address: string,
  ): Promise<{ id: string; address: string } | null>;
  getWalletById(
    user: string,
    walletId: string,
  ): Promise<{ address: string } | null>;
  getTarget(id: string): Promise<TargetRow | null>;
  takeAdvisoryLock(key: string): Promise<void>;
  findContributionByKey(
    user: string,
    key: string,
  ): Promise<CampaignContribution | null>;
  insertContribution(input: {
    campaignId: string;
    userId: string;
    walletId: string;
    amount: string;
    contractId: string;
    key: string;
    unsignedXdr: string;
    innerHash: string;
  }): Promise<CampaignContribution>;
  findContributionById(
    user: string,
    id: string,
  ): Promise<CampaignContribution | null>;
  attachHash(id: string, hash: string): Promise<void>;
  listHistory(user: string, cursor: string | null): Promise<Attempt[]>;
  sumConfirmed(user: string): Promise<string>;
  loadAttempt(user: string, id: string): Promise<Attempt | null>;
  markVerified(
    id: string,
    hash: string,
    confirmedAt: string,
    ledger: number,
    eventIndex: number,
  ): Promise<void>;
  markPendingFailure(id: string, hash: string, failed: boolean): Promise<void>;
  reloadAttempt(id: string): Promise<Attempt | null>;
}

/** Puerto de repositorio del contexto Donations (token de inyección). */
export abstract class DonationsRepository {
  abstract transaction<T>(work: (tx: DonationsTx) => Promise<T>): Promise<T>;
  abstract listPending(): Promise<Attempt[]>;
}
