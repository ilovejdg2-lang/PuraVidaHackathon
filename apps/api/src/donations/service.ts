import {
  ForbiddenException,
  Injectable,
  Inject,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { IdentityDatabase } from '../identity/database.js';
import {
  donationBalance,
  verifyTestnetDeposit,
} from '@humanitarian-platform/stellar';
import {
  formatMoney,
  parseMoney,
  safeExplorerTxUrl,
} from '@humanitarian-platform/shared';
import type { PoolClient } from 'pg';

type Attempt = {
  id: string;
  campaignId: string;
  campaign: string;
  organization: string;
  contractId: string;
  address: string;
  amount: string;
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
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

async function active(db: PoolClient, user: string) {
  const result = await db.query(
    'select id from resq.profiles where id=$1 and active',
    [user],
  );
  if (!result.rowCount)
    throw new ForbiddenException('Perfil inactivo o sin aprovisionar');
}

function present(attempt: Attempt) {
  return {
    ...attempt,
    amount: formatMoney(parseMoney(attempt.amount)),
    assetCode: 'USDC',
    network: 'testnet',
    explorerUrl: safeExplorerTxUrl(attempt.hash),
  };
}

@Injectable()
export class DonationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DonationsService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
  ) {}

  onModuleInit() {
    if (process.env.DONATIONS_RECONCILIATION !== 'true') return;
    this.timer = setInterval(() => {
      void this.reconcilePending();
    }, 30_000);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  async balance(user: string, wallet: string) {
    const address = await this.database.transaction(async (db) => {
      await active(db, user);
      const result = await db.query<{ address: string }>(
        "select address from resq.wallets where id=$1 and user_id=$2 and network='testnet'",
        [wallet, user],
      );
      if (!result.rows[0])
        throw new NotFoundException('Billetera verificada no encontrada');
      return result.rows[0].address;
    });
    return donationBalance(address);
  }

  history(user: string, cursor?: string) {
    return this.database.transaction(async (db) => {
      await active(db, user);
      const [page, total] = await Promise.all([
        db.query<Attempt>(
          attempts +
            ` where x.donor_user_id=$1 and x.idempotency_key is not null
            and ($2::uuid is null or (x.created_at,x.id) < (select created_at,id
              from resq.campaign_contributions where donor_user_id=$1 and id=$2 and idempotency_key is not null))
            order by x.created_at desc,x.id desc limit 21`,
          [user, cursor ?? null],
        ),
        db.query<{ amount: string }>(
          `select coalesce(sum(amount),0)::text as amount from resq.campaign_contributions
            where donor_user_id=$1 and status='confirmed' and verified_ledger is not null and not demo`,
          [user],
        ),
      ]);
      const items = page.rows.slice(0, 20);
      return {
        items: items.map(present),
        nextCursor: page.rows.length === 21 ? items[19].id : null,
        totalConfirmed: formatMoney(parseMoney(total.rows[0].amount)),
      };
    });
  }

  private load(user: string, id: string): Promise<Attempt> {
    return this.database.transaction(async (db) => {
      await active(db, user);
      const {
        rows: [attempt],
      } = await db.query<Attempt>(
        attempts +
          ' where x.id=$1 and x.donor_user_id=$2 and x.idempotency_key is not null',
        [id, user],
      );
      if (!attempt) throw new NotFoundException('Donativo no encontrado');
      return attempt;
    });
  }

  async receipt(user: string, id: string) {
    const attempt = await this.load(user, id);
    if (!attempt.ledger)
      throw new NotFoundException('Comprobante no disponible');
    return present(attempt);
  }

  async reconcile(user: string, campaign: string, id: string) {
    const attempt = await this.load(user, id);
    if (attempt.campaignId !== campaign)
      throw new NotFoundException('Donativo no encontrado');
    return present(await this.verify(attempt));
  }

  private async verify(attempt: Attempt): Promise<Attempt> {
    if (attempt.status !== 'pending' || !attempt.hash) return attempt;
    const proof = await verifyTestnetDeposit(attempt.hash, attempt).catch(
      () => {
        this.logger.warn('Stellar RPC no pudo verificar un depósito pendiente');
        return { status: 'pending' } as const;
      },
    );
    return this.database.transaction(async (db) => {
      if (proof.status === 'confirmed') {
        await db.query(
          `update resq.campaign_contributions
             set status='confirmed', confirmed_at=$3, verified_ledger=$4, verified_event_index=$5,
                 unsigned_xdr=null, last_checked_at=now()
           where id=$1 and tx_hash=$2 and status='pending'`,
          [
            attempt.id,
            attempt.hash,
            proof.confirmedAt,
            proof.ledger,
            proof.eventIndex,
          ],
        );
      } else {
        await db.query(
          `update resq.campaign_contributions
             set status=case when $3 then 'failed' else status end, last_checked_at=now()
           where id=$1 and tx_hash=$2 and status='pending'`,
          [attempt.id, attempt.hash, proof.status === 'failed'],
        );
        if (proof.status === 'unmatched')
          this.logger.warn('Un depósito requiere revisión de evidencia');
      }
      const result = await db.query<Attempt>(attempts + ' where x.id=$1', [
        attempt.id,
      ]);
      return result.rows[0];
    });
  }

  private async reconcilePending() {
    if (this.running) return;
    this.running = true;
    try {
      const pending = await this.database.transaction((db) =>
        db.query<Attempt>(
          attempts +
            ` where x.status='pending' and x.tx_hash is not null
          and x.idempotency_key is not null and
          (x.last_checked_at is null or x.last_checked_at < now() - interval '30 seconds')
          order by x.last_checked_at nulls first,x.created_at limit 10`,
        ),
      );
      for (const attempt of pending.rows) {
        try {
          await this.verify(attempt);
        } catch {
          this.logger.warn(
            'Quedó pendiente persistir una verificación Stellar',
          );
        }
      }
    } catch {
      this.logger.warn(
        'No se pudieron consultar los donativos por reconciliar',
      );
    } finally {
      this.running = false;
    }
  }
}
