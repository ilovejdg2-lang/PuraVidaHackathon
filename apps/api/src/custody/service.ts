import {
  BadRequestException, ConflictException, ForbiddenException, Inject, Injectable,
  NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { formatMoney, parseMoney } from '@humanitarian-platform/shared';
import { verifyPreparedTestnetTransaction } from '@humanitarian-platform/stellar';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { TrustlessWork, USDC_ISSUER } from './trustless-work.js';

type Campaign = { id: string; organization_id: string; escrow_contract_id: string | null; status: string };

@Injectable()
export class CustodyService {
  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
    @Inject(IdentityService) private readonly identity: IdentityService,
    @Inject(TrustlessWork) private readonly tw: TrustlessWork,
  ) {}

  private async campaign(db: PoolClient, id: string, lock = false): Promise<Campaign> {
    const { rows } = await db.query(`select id,organization_id,escrow_contract_id,status
      from resq.campaigns where id=$1 ${lock ? 'for update' : ''}`, [id]);
    if (!rows[0]) throw new NotFoundException('Campaña no encontrada');
    if (!rows[0].escrow_contract_id) throw new ConflictException('La campaña no tiene escrow confirmado');
    return rows[0] as Campaign;
  }

  private async activeWallet(db: PoolClient, user: string, address: string) {
    const { rows } = await db.query(`select 1 from resq.wallets w join resq.profiles p on p.id=w.user_id
      where w.user_id=$1 and w.address=$2 and w.network='testnet' and p.active for share of p`, [user, address]);
    if (!rows[0]) throw new ForbiddenException('La billetera no está vinculada a un perfil activo');
  }

  private async beneficiary(db: PoolClient, org: string) {
    const { rows } = await db.query(`select w.address from resq.designations d
      join resq.wallets w on w.id=d.wallet_id join resq.profiles p on p.id=d.user_id
      join resq.memberships m on m.user_id=d.user_id and m.organization_id=d.organization_id
      join resq.organizations o on o.id=d.organization_id
      where d.organization_id=$1 and d.active and p.active and m.active and m.role='operator'
      and o.status='verified' and w.network='testnet'`, [org]);
    if (!rows[0]) throw new ConflictException('Beneficiario sin billetera designada vigente');
    return rows[0].address as string;
  }

  private async state(campaign: Campaign, receiver: string) {
    const chain = await this.tw.state(campaign.escrow_contract_id!);
    if (chain.contractId !== campaign.escrow_contract_id || chain.engagementId !== campaign.id ||
      chain.roles.receiver !== receiver || chain.trustline.symbol !== 'USDC' ||
      chain.trustline.address !== USDC_ISSUER || chain.milestones.length !== 1) {
      throw new ConflictException('El escrow no coincide con la campaña, el beneficiario o USDC');
    }
    return chain;
  }

  async balances(id: string) {
    const campaign = await this.database.transaction((db) => this.campaign(db, id));
    const contractId = campaign.escrow_contract_id!;
    const [financial, available] = await Promise.all([this.tw.financial(contractId), this.tw.balance(contractId)]);
    return {
      campaignId: id, contractId, asset: 'USDC', network: 'testnet',
      raised: formatMoney(parseMoney(financial.totalDeposited)),
      available: formatMoney(parseMoney(available)),
      disbursed: formatMoney(parseMoney(financial.totalReleased)),
      source: { raised: 'Trustless Work indexed deposit history', available: 'Stellar on-chain token balance',
        disbursed: 'Trustless Work indexed releases (gross, before fees)' },
      consistency: 'Los valores indexados pueden retrasarse respecto al saldo on-chain',
    };
  }

  async request(user: string, campaignId: string, justification: string, evidenceIds: string[]) {
    // Lock the campaign so concurrent requests cannot create two pending releases.
    return this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId, true);
      if (campaign.status !== 'active' && campaign.status !== 'closed') throw new ConflictException('Campaña no habilitada');
      await this.identity.requireAccess(db, user, campaign.organization_id, 'manageCampaign', { responsibleOrg: campaign.organization_id });
      const { rows: pending } = await db.query(`select 1 from resq.campaign_disbursements
        where campaign_id=$1 and status in ('requested','in_review','approved','submitted') limit 1`, [campaignId]);
      if (pending[0]) throw new ConflictException('Ya existe una solicitud de liberación pendiente');
      const receiver = await this.beneficiary(db, campaign.organization_id);
      const chain = await this.state(campaign, receiver);
      if (chain.released || chain.dispute.isDisputed) throw new ConflictException('Escrow liberado o en disputa');
      const live = parseMoney(await this.tw.balance(campaign.escrow_contract_id!));
      const amount = parseMoney(String(chain.amount));
      if (live !== amount) throw new ConflictException('La custodia debe igualar el monto de liquidación única');
      const evidence = await db.query(`select id from resq.campaign_evidences
        where campaign_id=$1 and organization_id=$2 and id=any($3::uuid[]) and review_status<>'rejected'
          and disbursement_id is null`,
        [campaignId, campaign.organization_id, evidenceIds]);
      if (evidence.rows.length !== evidenceIds.length) throw new BadRequestException('Evidencias inexistentes o rechazadas');
      const id = randomUUID();
      await db.query(`insert into resq.campaign_disbursements
        (id,campaign_id,amount,recipient_label,justification,requested_by)
        values($1,$2,$3,$4,$5,$6)`, [id, campaignId, formatMoney(amount), receiver, justification, user]);
      await db.query(`update resq.campaign_evidences set disbursement_id=$2 where id=any($1::uuid[])`, [evidenceIds, id]);
      await db.query(`insert into resq.campaign_disbursement_events
        (disbursement_id,actor,from_status,to_status,reason)
        values($1,$2,null,'requested','Liberación solicitada con evidencias')`, [id, user]);
      return { id, status: 'requested', amount: formatMoney(amount), receiver, evidenceIds };
    });
  }

  async review(user: string, campaignId: string, id: string, approver: string) {
    return this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId, true);
      await this.activeWallet(db, user, approver);
      const { rows } = await db.query(`select * from resq.campaign_disbursements
        where campaign_id=$1 and id=$2 for update`, [campaignId, id]);
      const disbursement = rows[0];
      if (!disbursement) throw new NotFoundException('Solicitud no encontrada');
      if (disbursement.status !== 'requested' && disbursement.status !== 'in_review') throw new ConflictException('Solicitud no revisable');
      if (disbursement.requested_by === user) throw new ForbiddenException('El solicitante no puede aprobar');
      const chain = await this.state(campaign, await this.beneficiary(db, campaign.organization_id));
      if (!chain.roles.approvers.includes(approver) || !chain.milestones[0].approvals.approvedBy.includes(approver) ||
        chain.released || chain.dispute.isDisputed ||
        chain.milestones[0].approvals.approvalCount < chain.milestones[0].approvals.target)
        throw new ConflictException('El hito aún no está aprobado on-chain por el verificador');
      await db.query(`update resq.campaign_disbursements set status='approved', reviewed_by=$3,
        reviewed_at=now(),updated_at=now() where id=$1 and campaign_id=$2`, [id, campaignId, user]);
      await db.query(`insert into resq.campaign_disbursement_events
        (disbursement_id,actor,from_status,to_status,reason)
        values($1,$2,$3,'approved','Hito aprobado en el contrato')`, [id, user, disbursement.status]);
      return { id, status: 'approved' };
    });
  }

  async prepare(user: string, campaignId: string, id: string, signer: string) {
    return this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId, true);
      await this.activeWallet(db, user, signer);
      const { rows } = await db.query(`select * from resq.campaign_disbursements
        where campaign_id=$1 and id=$2 for update`, [campaignId, id]);
      const release = rows[0];
      if (!release) throw new NotFoundException('Solicitud no encontrada');
      if (release.status !== 'approved' || !release.reviewed_by || release.reviewed_by === user || release.requested_by === user)
        throw new ForbiddenException('Se requiere revisión independiente y firmante separado');
      if ((await db.query('select 1 from resq.custody_release_intents where disbursement_id=$1', [id])).rows[0])
        throw new ConflictException('Liberación ya preparada');
      const receiver = await this.beneficiary(db, campaign.organization_id);
      const chain = await this.state(campaign, receiver);
      const reviewer = await db.query(`select 1 from resq.wallets
        where user_id=$1 and network='testnet' and address=any($2::text[])`,
        [release.reviewed_by, chain.roles.approvers]);
      if (!reviewer.rows[0] || release.recipient_label !== receiver)
        throw new ForbiddenException('Revisor o beneficiario no coincide con el contrato');
      if (signer === receiver || !chain.roles.releaseSigners.includes(signer) || chain.released || chain.dispute.isDisputed ||
        chain.milestones[0].approvals.approvalCount < chain.milestones[0].approvals.target)
        throw new ForbiddenException('Firmante o estado on-chain no habilitado');
      if (parseMoney(await this.tw.balance(campaign.escrow_contract_id!)) !== parseMoney(String(chain.amount)))
        throw new ConflictException('Saldo de escrow distinto del desembolso acordado');
      const built = await this.tw.buildRelease(campaign.escrow_contract_id!, signer);
      await db.query(`insert into resq.custody_release_intents
        (disbursement_id,campaign_id,signer_address,unsigned_xdr,prepared_hash) values ($1,$2,$3,$4,$5)`,
        [id, campaignId, signer, built.unsignedXdr, built.txHash]);
      return { unsignedXdr: built.unsignedXdr, txHash: built.txHash, contractId: campaign.escrow_contract_id };
    });
  }

  async submit(user: string, campaignId: string, id: string, signedXdr: string) {
    return this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId, true);
      const { rows } = await db.query(`select i.*,d.status from resq.custody_release_intents i
        join resq.campaign_disbursements d on d.id=i.disbursement_id
        where i.disbursement_id=$1 and i.campaign_id=$2 for update of i,d`, [id, campaignId]);
      const intent = rows[0];
      if (!intent) throw new NotFoundException('Liberación no preparada');
      if (intent.status !== 'approved' || intent.tx_hash) throw new ConflictException('Liberación ya enviada');
      await this.activeWallet(db, user, intent.signer_address);
      if (!verifyPreparedTestnetTransaction(intent.unsigned_xdr, signedXdr, intent.signer_address, intent.prepared_hash))
        throw new BadRequestException('La transacción firmada no coincide con la liberación preparada');
      const receipt = await this.tw.submit(signedXdr);
      if (receipt.txHash.toLowerCase() !== intent.prepared_hash.toLowerCase())
        throw new ServiceUnavailableException('Hash confirmado distinto de la liberación preparada');
      // A network receipt is not enough to record a payout until on-chain state confirms release.
      let confirmed = false;
      try {
        confirmed = (await this.state(campaign, await this.beneficiary(db, campaign.organization_id))).released;
      } catch { /* Read lag: leave the payment submitted, never falsely confirmed. */ }
      await db.query(`update resq.custody_release_intents set tx_hash=$2,ledger=$3,
        confirmed_at=case when $4 then now() else null end where disbursement_id=$1`,
        [id, receipt.txHash, receipt.ledger, confirmed]);
      await db.query(`update resq.campaign_disbursements set status=$2,tx_hash=$3,
        submitted_at=now(),confirmed_at=case when $2='confirmed' then now() else null end,updated_at=now()
        where id=$1`, [id, confirmed ? 'confirmed' : 'submitted', receipt.txHash]);
      await db.query(`insert into resq.campaign_disbursement_events
        (disbursement_id,actor,from_status,to_status,reason) values($1,$2,'approved',$3,$4)`,
        [id, user, confirmed ? 'confirmed' : 'submitted', confirmed ? 'Liberación confirmada en Stellar' : 'Enviada; lectura on-chain pendiente']);
      return { id, status: confirmed ? 'confirmed' : 'submitted', txHash: receipt.txHash, ledger: receipt.ledger };
    });
  }

  async reconcile(user: string, campaignId: string, id: string) {
    return this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId, true);
      const { rows } = await db.query(`select i.*,d.status,d.requested_by from resq.custody_release_intents i
        join resq.campaign_disbursements d on d.id=i.disbursement_id
        where i.disbursement_id=$1 and i.campaign_id=$2 for update of i,d`, [id, campaignId]);
      const intent = rows[0];
      if (!intent) throw new NotFoundException('Liberación no encontrada');
      if (intent.requested_by !== user) await this.activeWallet(db, user, intent.signer_address);
      if (intent.status === 'confirmed') return { id, status: 'confirmed', txHash: intent.tx_hash };
      if (intent.status !== 'submitted' || !intent.tx_hash) throw new ConflictException('Liberación aún no enviada');
      if (!(await this.tw.transactionConfirmed(intent.tx_hash)))
        throw new ConflictException('Transacción sin confirmación exitosa en Stellar');
      const chain = await this.state(campaign, await this.beneficiary(db, campaign.organization_id));
      if (!chain.released) throw new ConflictException('El escrow todavía no refleja la liberación');
      await db.query(`update resq.custody_release_intents set confirmed_at=now() where disbursement_id=$1`, [id]);
      await db.query(`update resq.campaign_disbursements set status='confirmed',confirmed_at=now(),updated_at=now()
        where id=$1 and status='submitted'`, [id]);
      await db.query(`insert into resq.campaign_disbursement_events
        (disbursement_id,actor,from_status,to_status,reason)
        values($1,$2,'submitted','confirmed','Liberación verificada en Stellar y escrow')`, [id, user]);
      return { id, status: 'confirmed', txHash: intent.tx_hash };
    });
  }
}
