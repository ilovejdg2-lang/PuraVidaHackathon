/**
 * Adapter Postgres del contexto Donations.
 *
 * Implementa el puerto `DonationsRepository` sobre `IdentityDatabase`
 * (transacción/pool ya existente). Todo el SQL nativo de Postgres
 * (`pg_advisory_xact_lock`, `hashtextextended`, casts `::uuid`/`::text`,
 * `jsonb`, `interval`) queda acá, dentro del adapter.
 *
 * No cambia la semántica ni el SQL resultante respecto de la versión anterior.
 */

import { Inject, Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from '../identity/database.js';
import {
  Attempt,
  CampaignContribution,
  DonationsRepository,
  DonationsTx,
  TargetRow,
} from './repository.js';

type AttemptRow = {
  id: string;
  campaignId: string;
  campaign: string;
  organization: string;
  contractId: string;
  address: string;
  amount: string;
  status: string;
  hash: string | null;
  createdAt: Date;
  confirmedAt: Date | null;
  ledger: string | null;
};

const attempts = `select x.id, x.campaign_id as "campaignId", c.name as campaign, o.name as organization,
  x.escrow_contract_id as "contractId", w.address, x.amount::text, x.status, x.tx_hash as hash,
  x.created_at as "createdAt", x.confirmed_at as "confirmedAt", x.verified_ledger as ledger
  from resq.campaign_contributions x
  join resq.campaigns c on c.id=x.campaign_id
  join resq.organizations o on o.id=c.organization_id
  join resq.wallets w on w.id=x.wallet_id and w.user_id=x.donor_user_id`;

function toAttempt(row: AttemptRow): Attempt {
  return {
    id: row.id,
    campaignId: row.campaignId,
    campaign: row.campaign,
    organization: row.organization,
    contractId: row.contractId,
    address: row.address,
    amount: row.amount,
    status: row.status as Attempt['status'],
    hash: row.hash,
    createdAt: row.createdAt,
    confirmedAt: row.confirmedAt,
    ledger: row.ledger,
  };
}

/** Implementación concreta de las operaciones dentro de una transacción. */
@Injectable()
export class PostgresDonationsTx implements DonationsTx {
  constructor(private readonly client: PoolClient) {}

  async isProfileActive(user: string): Promise<boolean> {
    const result = await this.client.query(
      'select id from resq.profiles where id=$1 and active',
      [user],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async getWalletByAddress(
    user: string,
    address: string,
  ): Promise<{ id: string; address: string } | null> {
    const { rows: [wallet] } = await this.client.query<{
      id: string;
      address: string;
    }>(
      "select id, address from resq.wallets where user_id=$1 and address=$2 and network='testnet'",
      [user, address],
    );
    return wallet ?? null;
  }

  async getWalletById(
    user: string,
    walletId: string,
  ): Promise<{ address: string } | null> {
    const { rows: [wallet] } = await this.client.query<{ address: string }>(
      "select address from resq.wallets where id=$1 and user_id=$2 and network='testnet'",
      [walletId, user],
    );
    return wallet ?? null;
  }

  async getTarget(id: string): Promise<TargetRow | null> {
    const { rows: [campaign] } = await this.client.query<TargetRow>(
      'select * from resq.donation_targets where id=$1',
      [id],
    );
    return campaign ?? null;
  }

  async takeAdvisoryLock(key: string): Promise<void> {
    await this.client.query(
      'select pg_advisory_xact_lock(hashtextextended($1, 0))',
      [key],
    );
  }

  async findContributionByKey(
    user: string,
    key: string,
  ): Promise<CampaignContribution | null> {
    const { rows: [row] } = await this.client.query<CampaignContribution>(
      `select id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, unsigned_xdr, inner_hash
         from resq.campaign_contributions where donor_user_id=$1 and idempotency_key=$2`,
      [user, key],
    );
    return row ?? null;
  }

  async insertContribution(input: {
    campaignId: string;
    userId: string;
    walletId: string;
    amount: string;
    contractId: string;
    key: string;
    unsignedXdr: string;
    innerHash: string;
  }): Promise<CampaignContribution> {
    const { rows: [row] } = await this.client.query<CampaignContribution>(
      `insert into resq.campaign_contributions (campaign_id, donor_user_id, wallet_id, amount,
          escrow_contract_id, idempotency_key, unsigned_xdr, inner_hash, recorded_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$2)
       returning id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, unsigned_xdr, inner_hash`,
      [
        input.campaignId,
        input.userId,
        input.walletId,
        input.amount,
        input.contractId,
        input.key,
        input.unsignedXdr,
        input.innerHash,
      ],
    );
    return row;
  }

  async findContributionById(
    user: string,
    id: string,
  ): Promise<CampaignContribution | null> {
    const { rows: [attempt] } = await this.client.query<CampaignContribution>(
      `select id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, inner_hash
         from resq.campaign_contributions where id=$1 and donor_user_id=$2 and idempotency_key is not null`,
      [id, user],
    );
    return attempt ?? null;
  }

  async attachHash(id: string, hash: string): Promise<void> {
    await this.client.query(
      'update resq.campaign_contributions set tx_hash=$2 where id=$1',
      [id, hash],
    );
  }

  async listHistory(user: string, cursor: string | null): Promise<Attempt[]> {
    const { rows } = await this.client.query<AttemptRow>(
      attempts +
        ` where x.donor_user_id=$1 and x.idempotency_key is not null
        and ($2::uuid is null or (x.created_at,x.id) < (select created_at,id
          from resq.campaign_contributions where donor_user_id=$1 and id=$2 and idempotency_key is not null))
        order by x.created_at desc,x.id desc limit 21`,
      [user, cursor],
    );
    return rows.map(toAttempt);
  }

  async sumConfirmed(user: string): Promise<string> {
    const { rows: [row] } = await this.client.query<{ amount: string }>(
      `select coalesce(sum(amount),0)::text as amount from resq.campaign_contributions
        where donor_user_id=$1 and status='confirmed' and verified_ledger is not null and not demo`,
      [user],
    );
    return row.amount;
  }

  async loadAttempt(user: string, id: string): Promise<Attempt | null> {
    const { rows: [attempt] } = await this.client.query<AttemptRow>(
      attempts + ' where x.id=$1 and x.donor_user_id=$2 and x.idempotency_key is not null',
      [id, user],
    );
    return attempt ? toAttempt(attempt) : null;
  }

  async markVerified(
    id: string,
    hash: string,
    confirmedAt: string,
    ledger: number,
    eventIndex: number,
  ): Promise<void> {
    await this.client.query(
      `update resq.campaign_contributions
         set status='confirmed', confirmed_at=$3, verified_ledger=$4, verified_event_index=$5,
             unsigned_xdr=null, last_checked_at=now()
       where id=$1 and tx_hash=$2 and status='pending'`,
      [id, hash, confirmedAt, ledger, eventIndex],
    );
  }

  async markPendingFailure(
    id: string,
    hash: string,
    failed: boolean,
  ): Promise<void> {
    await this.client.query(
      `update resq.campaign_contributions
         set status=case when $3 then 'failed' else status end, last_checked_at=now()
       where id=$1 and tx_hash=$2 and status='pending'`,
      [id, hash, failed],
    );
  }

  async reloadAttempt(id: string): Promise<Attempt | null> {
    const { rows: [attempt] } = await this.client.query<AttemptRow>(
      attempts + ' where x.id=$1',
      [id],
    );
    return attempt ? toAttempt(attempt) : null;
  }
}

/** Adapter Postgres del puerto `DonationsRepository`. */
@Injectable()
export class PostgresDonationsRepository extends DonationsRepository {
  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
  ) {
    super();
  }

  async transaction<T>(work: (tx: DonationsTx) => Promise<T>): Promise<T> {
    return this.database.transaction(async (client) => {
      const tx = new PostgresDonationsTx(client);
      return work(tx);
    });
  }

  async listPending(): Promise<Attempt[]> {
    return this.database.transaction(async (client) => {
      const { rows } = await client.query<AttemptRow>(
        attempts +
          ` where x.status='pending' and x.tx_hash is not null
        and x.idempotency_key is not null and
        (x.last_checked_at is null or x.last_checked_at < now() - interval '30 seconds')
        order by x.last_checked_at nulls first,x.created_at limit 10`,
      );
      return rows.map(toAttempt);
    });
  }
}
