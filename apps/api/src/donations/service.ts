import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  type OnModuleDestroy,
  type OnModuleInit,
  UnprocessableEntityException,
} from '@nestjs/common';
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
import {
  Attempt,
  CampaignContribution,
  DonationsRepository,
  DonationsTx,
  TargetRow,
} from './repository.js';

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
    @Inject(DonationsRepository) private readonly repo: DonationsRepository,
    @Inject(TrustlessWork) private readonly tw: TrustlessWork,
  ) {}

  private async assertActive(tx: DonationsTx, user: string) {
    if (!(await tx.isProfileActive(user)))
      throw new ForbiddenException('Perfil inactivo o sin aprovisionar');
  }

  private async requireWallet(
    tx: DonationsTx,
    user: string,
    walletId: string,
  ) {
    const wallet = await tx.getWalletById(user, walletId);
    if (!wallet) throw new NotFoundException('Billetera Testnet verificada no encontrada');
    return wallet;
  }

  private async requireTarget(tx: DonationsTx, id: string): Promise<TargetRow> {
    const campaign = await tx.getTarget(id);
    if (
      !campaign ||
      campaign.organization_status !== 'verified' ||
      !acceptsDonations({ status: campaign.status, escrowStatus: campaign.escrow_status }) ||
      !campaign.escrow_contract_id
    ) throw new ConflictException('Campaña sin escrow autorizado para recibir aportes');
    return campaign;
  }

  async preview(user: string, campaignId: string, address: string) {
    return this.repo.transaction(async (tx) => {
      await this.assertActive(tx, user);
      const wallet = await tx.getWalletByAddress(user, address);
      if (!wallet) throw new NotFoundException('Verificá esta billetera desde Mi cuenta');
      const campaign = await this.requireTarget(tx, campaignId);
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
    return this.repo.transaction(async (tx) => {
      await this.assertActive(tx, user);
      await tx.takeAdvisoryLock(user + key);
      const existing = await tx.findContributionByKey(user, key);
      if (existing) {
        if (
          existing.campaign_id !== input.campaignId ||
          existing.wallet_id !== input.walletId ||
          parseMoney(existing.amount) !== parseMoney(input.amount)
        ) throw new ConflictException('La clave ya corresponde a otro intento');
        return prepared(existing);
      }
      const wallet = await this.requireWallet(tx, user, input.walletId);
      const campaign = await this.requireTarget(tx, input.campaignId);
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
      const row = await tx.insertContribution({
        campaignId: input.campaignId,
        userId: user,
        walletId: input.walletId,
        amount: input.amount,
        contractId,
        key,
        unsignedXdr,
        innerHash,
      });
      return prepared(row);
    });
  }

  async submit(user: string, input: { donationId: string }, signedXdr: string) {
    const id = input.donationId;
    const result = await this.repo.transaction(async (tx) => {
      await this.assertActive(tx, user);
      await tx.takeAdvisoryLock(id);
      const attempt = await tx.findContributionById(user, id);
      if (!attempt) throw new NotFoundException('Donativo no encontrado');
      const wallet = await this.requireWallet(tx, user, attempt.wallet_id);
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
        const campaign = await this.requireTarget(tx, attempt.campaign_id);
        if (campaign.escrow_contract_id !== attempt.escrow_contract_id)
          throw new ConflictException('Cambió el escrow de la campaña');
        try {
          await tx.attachHash(id, signed.hash);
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
    const address = await this.repo.transaction(async (tx) => {
      await this.assertActive(tx, user);
      const row = await tx.getWalletById(user, wallet);
      if (!row) throw new NotFoundException('Billetera verificada no encontrada');
      return row.address;
    });
    return donationBalance(address);
  }

  history(user: string, cursor?: string) {
    return this.repo.transaction(async (tx) => {
      await this.assertActive(tx, user);
      const [items, confirmed] = await Promise.all([
        tx.listHistory(user, cursor ?? null),
        tx.sumConfirmed(user),
      ]);
      const page = items.slice(0, 20);
      return {
        items: page.map(present),
        nextCursor: items.length === 21 ? page[19].id : null,
        totalConfirmed: formatMoney(parseMoney(confirmed)),
      };
    });
  }

  private load(user: string, id: string): Promise<Attempt> {
    return this.repo.transaction(async (tx) => {
      await this.assertActive(tx, user);
      const attempt = await tx.loadAttempt(user, id);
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
    const id = attempt.id;
    const hash = attempt.hash;
    const proof = await verifyTestnetDeposit(hash, attempt).catch(
      () => {
        this.logger.warn('Stellar RPC no pudo verificar un depósito pendiente');
        return { status: 'pending' } as const;
      },
    );
    return this.repo.transaction(async (tx) => {
      if (proof.status === 'confirmed') {
        await tx.markVerified(
          id,
          hash,
          proof.confirmedAt,
          proof.ledger,
          proof.eventIndex,
        );
      } else {
        await tx.markPendingFailure(id, hash, proof.status === 'failed');
        if (proof.status === 'unmatched')
          this.logger.warn('Un depósito requiere revisión de evidencia');
      }
      const result = await tx.reloadAttempt(id);
      return result!;
    });
  }

  private async reconcilePending() {
    if (this.running) return;
    this.running = true;
    try {
      const pending = await this.repo.listPending();
      for (const attempt of pending) {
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
