import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Inject,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  type OnModuleDestroy,
  type OnModuleInit,
  UnprocessableEntityException,
} from '@nestjs/common';
import { IdentityDatabase } from '../identity/database.js';
import { TrustlessWork } from '../custody/trustless-work.js';
import {
  donationBalance,
  verifyTestnetDeposit,
  preflightTestnetDeposit,
  inspectDepositEnvelope,
} from '@humanitarian-platform/stellar';
import {
  acceptsDonations,
  formatMoney,
  fundPayload,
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

type CampaignContribution = {
  id: string;
  campaign_id: string;
  wallet_id: string;
  amount: string;
  escrow_contract_id: string;
  status: string;
  tx_hash: string | null;
  unsigned_xdr: string;
  inner_hash: string;
};

function prepared(attempt: CampaignContribution) {
  return {
    id: attempt.id,
    unsignedXdr: attempt.status === 'pending' ? attempt.unsigned_xdr : null,
    amount: formatMoney(parseMoney(attempt.amount)),
    contractId: attempt.escrow_contract_id,
    hash: attempt.tx_hash,
    status: attempt.status,
    network: 'testnet',
  };
}

async function getWallet(db: PoolClient, user: string, walletId: string) {
  const { rows: [wallet] } = await db.query<{ address: string }>(
    "select address from resq.wallets where id=$1 and user_id=$2 and network='testnet'",
    [walletId, user],
  );
  if (!wallet) throw new NotFoundException('Billetera Testnet verificada no encontrada');
  return wallet;
}

async function target(db: PoolClient, id: string) {
  const { rows: [campaign] } = await db.query<{
    name: string;
    organization_name: string;
    status: 'active';
    escrow_status: 'ready';
    escrow_contract_id: string;
    organization_status: string;
  }>('select * from resq.donation_targets where id=$1', [id]);
  if (
    !campaign ||
    campaign.organization_status !== 'verified' ||
    !acceptsDonations({ status: campaign.status, escrowStatus: campaign.escrow_status }) ||
    !campaign.escrow_contract_id
  ) throw new ConflictException('Campaña sin escrow autorizado para recibir aportes');
  return campaign;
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
    @Inject(TrustlessWork) private readonly tw: TrustlessWork,
  ) {}

  async preview(user: string, campaignId: string, address: string) {
    return this.database.transaction(async (db) => {
      await active(db, user);
      const { rows: [wallet] } = await db.query<{ id: string; address: string }>(
        "select id, address from resq.wallets where user_id=$1 and address=$2 and network='testnet'",
        [user, address],
      );
      if (!wallet) throw new NotFoundException('Verificá esta billetera desde Mi cuenta');
      const campaign = await target(db, campaignId);
      const balance = await donationBalance(wallet.address);
      return {
        ...balance,
        walletId: wallet.id,
        name: campaign.name,
        organization: campaign.organization_name,
        contractId: campaign.escrow_contract_id,
      };
    });
  }

  async prepare(user: string, input: { campaignId: string; walletId: string; amount: string }, key: string) {
    return this.database.transaction(async (db) => {
      await active(db, user);
      await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [user + key]);
      const { rows: [existing] } = await db.query<CampaignContribution>(
        `select id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, unsigned_xdr, inner_hash
           from resq.campaign_contributions where donor_user_id=$1 and idempotency_key=$2`,
        [user, key],
      );
      if (existing) {
        if (
          existing.campaign_id !== input.campaignId ||
          existing.wallet_id !== input.walletId ||
          parseMoney(existing.amount) !== parseMoney(input.amount)
        ) throw new ConflictException('La clave ya corresponde a otro intento');
        return prepared(existing);
      }
      const wallet = await getWallet(db, user, input.walletId);
      const campaign = await target(db, input.campaignId);
      const contractId = campaign.escrow_contract_id;
      const balance = await donationBalance(wallet.address);
      if (balance.status === 'unavailable') throw new ServiceUnavailableException('Stellar no respondió');
      if (balance.status !== 'ready' || !balance.usdcAvailable || parseMoney(balance.usdcAvailable) < parseMoney(input.amount))
        throw new UnprocessableEntityException('Saldo USDC insuficiente o trustline sin habilitar');
      let payload: ReturnType<typeof fundPayload>;
      try {
        payload = fundPayload({ contractId, signer: wallet.address, amount: input.amount });
      } catch {
        throw new UnprocessableEntityException('Monto o destino fuera de los límites del depósito');
      }
      let unsignedXdr: string;
      try {
        const prep = (await this.tw.prepareFund(payload)) as { unsignedXdr: string };
        unsignedXdr = prep.unsignedXdr;
      } catch {
        throw new BadGatewayException('Trustless Work no pudo preparar el depósito');
      }
      let innerHash: string;
      try {
        ({ innerHash } = await preflightTestnetDeposit(unsignedXdr, { address: wallet.address, contractId, amount: input.amount }));
      } catch {
        throw new BadGatewayException('El XDR de Trustless Work no corresponde al depósito');
      }
      const { rows: [row] } = await db.query<CampaignContribution>(
        `insert into resq.campaign_contributions (campaign_id, donor_user_id, wallet_id, amount,
            escrow_contract_id, idempotency_key, unsigned_xdr, inner_hash, recorded_by)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$2)
         returning id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, unsigned_xdr, inner_hash`,
        [input.campaignId, user, input.walletId, input.amount, contractId, key, unsignedXdr, innerHash],
      );
      return prepared(row);
    });
  }

  async submit(user: string, input: { donationId: string }, signedXdr: string) {
    const id = input.donationId;
    const result = await this.database.transaction(async (db) => {
      await active(db, user);
      await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [id]);
      const { rows: [attempt] } = await db.query<CampaignContribution>(
        `select id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, inner_hash
           from resq.campaign_contributions where id=$1 and donor_user_id=$2 and idempotency_key is not null`,
        [id, user],
      );
      if (!attempt) throw new NotFoundException('Donativo no encontrado');
      const wallet = await getWallet(db, user, attempt.wallet_id);
      let signed: ReturnType<typeof inspectDepositEnvelope>;
      try {
        signed = inspectDepositEnvelope(signedXdr, {
          address: wallet.address,
          contractId: attempt.escrow_contract_id,
          amount: attempt.amount,
        });
      } catch {
        throw new BadRequestException('El XDR firmado no corresponde al depósito');
      }
      if (signed.innerHash !== attempt.inner_hash || (attempt.tx_hash && signed.hash !== attempt.tx_hash))
        throw new ConflictException('El XDR firmado no coincide con el intento');
      if (attempt.status === 'pending' && !attempt.tx_hash) {
        const campaign = await target(db, attempt.campaign_id);
        if (campaign.escrow_contract_id !== attempt.escrow_contract_id)
          throw new ConflictException('Cambió el escrow de la campaña');
        try {
          await db.query('update resq.campaign_contributions set tx_hash=$2 where id=$1', [id, signed.hash]);
        } catch (error) {
          if ((error as { code?: string }).code === '23505')
            throw new ConflictException('La operación ya pertenece a otro intento');
          throw error;
        }
      }
      const send = attempt.status === 'pending';
      return { id, hash: signed.hash, send };
    });
    const relayAccepted = result.send ? await this.tw.relay(signedXdr) : null;
    return { id: result.id, hash: result.hash, relayAccepted };
  }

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
