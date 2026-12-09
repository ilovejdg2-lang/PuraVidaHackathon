import {
  BadRequestException, ConflictException, ForbiddenException, Inject, Injectable,
  NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { feeFromBasisPoints, formatMoney, parseMoney } from '@humanitarian-platform/shared';
import { verifyPreparedTestnetTransaction } from '@humanitarian-platform/stellar';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { CampaignsService } from '../campaigns/service.js';
import { StoragePort, STORAGE_PORT } from '../storage/storage.js';
import { PLATFORM_FEE_CONFIG, type PlatformFeeConfig } from './platform-fee.config.js';
import { TrustlessWork, USDC_ISSUER } from './trustless-work.js';
import { demoEscrowRoles, type DemoEscrowRoles } from './demo-roles.js';

type Campaign = { id: string; organization_id: string; escrow_contract_id: string | null; status: string; demo_auto_release: boolean };

@Injectable()
export class CustodyService {
  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
    @Inject(IdentityService) private readonly identity: IdentityService,
    @Inject(TrustlessWork) private readonly tw: TrustlessWork,
    @Inject(CampaignsService) private readonly campaigns: CampaignsService,
    @Inject(STORAGE_PORT) private readonly storage: StoragePort,
    @Inject(PLATFORM_FEE_CONFIG) private readonly platformFee: PlatformFeeConfig,
  ) {}

  async prepareDeploy(user: string, id: string, roles: {
    signer: string; admin: string; approver?: string; releaseSigner?: string;
    disputeResolver?: string; platform?: string; autoReleaseTestnet?: boolean;
  }) {
    const { autoReleaseTestnet, ...addresses } = roles;
    if (autoReleaseTestnet && process.env.ESCROW_AUTO_RELEASE_TESTNET !== 'true')
      throw new ConflictException('La liberación automática Testnet no está habilitada');
    const defaults = autoReleaseTestnet || !addresses.approver || !addresses.releaseSigner ||
      !addresses.disputeResolver || !addresses.platform ? demoEscrowRoles() : null;
    const resolvedRoles: { signer: string; admin: string } & DemoEscrowRoles = {
      ...addresses,
      ...(defaults ? { ...defaults } : {}),
    } as { signer: string; admin: string } & DemoEscrowRoles;
    return this.database.transaction(async (db) => {
      const { rows: [campaign] } = await db.query(`select id,organization_id,name,emergency_description,goal_amount,
        escrow_contract_id,status,platform_fee_bps from resq.campaigns where id=$1 for update`, [id]);
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      await this.identity.requireAccess(db, user, campaign.organization_id, 'manageCampaign',
        { responsibleOrg: campaign.organization_id });
      if (campaign.escrow_contract_id || !['draft', 'active'].includes(campaign.status))
        throw new ConflictException('La campaña no admite otro escrow');
      const designated = await db.query(`select 1 from resq.designations d
        join resq.wallets w on w.id=d.wallet_id
        join resq.memberships m on m.user_id=d.user_id and m.organization_id=d.organization_id
        where d.organization_id=$1 and d.user_id=$2 and d.active and m.active and m.role='operator'
          and w.network='testnet' and w.address=$3`, [campaign.organization_id, user, resolvedRoles.signer]);
      if (!designated.rows[0]) throw new ForbiddenException('Firmá con la billetera designada de la organización');
      if (new Set(Object.values(resolvedRoles)).size !== Object.values(resolvedRoles).length)
        throw new BadRequestException('Los roles del escrow deben usar billeteras distintas');
      const existing = await db.query('select * from resq.campaign_escrow_deployments where campaign_id=$1', [id]);
      if (existing.rows[0]) {
        if (existing.rows[0].signer_address !== resolvedRoles.signer || existing.rows[0].tx_hash)
          throw new ConflictException('La creación ya fue enviada; comprobá su estado antes de reintentar');
        return { unsignedXdr: existing.rows[0].unsigned_xdr as string,
          txHash: existing.rows[0].prepared_hash as string, contractId: existing.rows[0].contract_id as string };
      }
      const value = parseMoney(String(campaign.goal_amount));
      if (value <= 0n || value > BigInt(Number.MAX_SAFE_INTEGER))
        throw new BadRequestException('Meta fuera del rango seguro para USDC');
      // El fee por campaña (platform_fee_bps) tiene prioridad sobre el default global.
      const feeBps = campaign.platform_fee_bps ?? this.platformFee.basisPoints;
      const built = await this.tw.buildDeploy({
        signer: resolvedRoles.signer, engagementId: id, title: campaign.name,
        description: campaign.emergency_description, amount: Number(campaign.goal_amount),
        platformFee: feeFromBasisPoints(Number(campaign.goal_amount), feeBps),
        roles: { admin: resolvedRoles.admin, serviceProviders: [resolvedRoles.signer], receiver: resolvedRoles.signer,
          approvers: [resolvedRoles.approver], releaseSigners: [resolvedRoles.releaseSigner],
          disputeResolvers: [resolvedRoles.disputeResolver], platform: resolvedRoles.platform },
        milestones: [{ description: 'Entrega documentada y verificada', status: 'pending', approvalsTarget: 1 }],
        trustline: { symbol: 'USDC', address: USDC_ISSUER },
      });
      await db.query(`insert into resq.campaign_escrow_deployments
        (campaign_id,signer_address,approver_address,release_signer_address,contract_id,unsigned_xdr,prepared_hash)
        values ($1,$2,$3,$4,$5,$6,$7)`,
        [id, resolvedRoles.signer, resolvedRoles.approver, resolvedRoles.releaseSigner, built.contractId, built.unsignedXdr, built.txHash]);
      if (autoReleaseTestnet)
        await db.query('update resq.campaigns set demo_auto_release=true where id=$1', [id]);
      return built;
    });
  }

  demoEscrowRoles() {
    return demoEscrowRoles();
  }

  async submitDeploy(user: string, id: string, signedXdr: string) {
    const receipt = await this.database.transaction(async (db) => {
      const { rows: [campaign] } = await db.query('select organization_id from resq.campaigns where id=$1 for update', [id]);
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      await this.identity.requireAccess(db, user, campaign.organization_id, 'manageCampaign',
        { responsibleOrg: campaign.organization_id });
      const { rows: [intent] } = await db.query('select * from resq.campaign_escrow_deployments where campaign_id=$1 for update', [id]);
      if (!intent) throw new NotFoundException('Creación de escrow no preparada');
      if (intent.tx_hash) throw new ConflictException('Creación ya enviada; comprobá su estado');
      await this.activeWallet(db, user, intent.signer_address);
      if (!verifyPreparedTestnetTransaction(intent.unsigned_xdr, signedXdr, intent.signer_address, intent.prepared_hash))
        throw new BadRequestException('La firma no corresponde al escrow preparado');
      const result = await this.tw.submit(signedXdr);
      if (result.txHash.toLowerCase() !== intent.prepared_hash.toLowerCase())
        throw new ServiceUnavailableException('Hash de creación inesperado');
      await db.query('update resq.campaign_escrow_deployments set tx_hash=$2,ledger=$3 where campaign_id=$1',
        [id, result.txHash, result.ledger]);
      return { ...result, contractId: intent.contract_id as string };
    });
    // Indexers can lag the ledger: a submitted deployment is never labelled ready prematurely.
    try { return await this.reconcileDeploy(user, id); }
    catch { return { ...receipt, status: 'submitted' as const }; }
  }

  async reconcileDeploy(user: string, id: string) {
    const intent = await this.database.transaction(async (db) => {
      const { rows: [campaign] } = await db.query('select organization_id,escrow_contract_id,goal_amount from resq.campaigns where id=$1', [id]);
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      await this.identity.requireAccess(db, user, campaign.organization_id, 'manageCampaign',
        { responsibleOrg: campaign.organization_id });
      const { rows: [row] } = await db.query('select * from resq.campaign_escrow_deployments where campaign_id=$1', [id]);
      if (!row?.tx_hash) throw new ConflictException('El escrow todavía no fue enviado');
      if (campaign.escrow_contract_id && campaign.escrow_contract_id !== row.contract_id)
        throw new ConflictException('La campaña tiene otro escrow registrado');
      return { ...row, goal_amount: String(campaign.goal_amount) };
    });
    if (!(await this.tw.transactionConfirmed(intent.tx_hash)))
      throw new ConflictException('La transacción aún no está confirmada en Stellar');
    const chain = await this.tw.state(intent.contract_id);
    if (chain.contractId !== intent.contract_id || chain.engagementId !== id ||
      chain.roles.receiver !== intent.signer_address || chain.trustline.symbol !== 'USDC' ||
      chain.trustline.address !== USDC_ISSUER || chain.roles.approvers.length !== 1 ||
      chain.roles.approvers[0] !== intent.approver_address || chain.roles.releaseSigners.length !== 1 ||
      chain.roles.releaseSigners[0] !== intent.release_signer_address ||
      parseMoney(String(chain.amount)) !== parseMoney(intent.goal_amount))
      throw new ConflictException('El contrato no corresponde a esta campaña y su billetera');
    await this.database.transaction(async (db) => {
      await db.query(`update resq.campaign_escrow_deployments set confirmed_at=now()
        where campaign_id=$1 and tx_hash=$2`, [id, intent.tx_hash]);
    });
    await this.campaigns.updateEscrow(user, id, 'ready', intent.contract_id, true);
    return { status: 'ready' as const, contractId: intent.contract_id as string,
      txHash: intent.tx_hash as string, ledger: Number(intent.ledger) };
  }

  private async campaign(db: PoolClient, id: string, lock = false): Promise<Campaign> {
    const { rows } = await db.query(`select id,organization_id,escrow_contract_id,status,demo_auto_release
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

  /**
   * Resolve the approved supplier (kind=supplier, status=verified) designated as
   * the intended recipient of a disbursement earmark. Only its verified Testnet
   * wallet qualifies; this mirrors `beneficiary` but for the supplier org.
   */
  private async supplierRecipient(db: PoolClient, supplierOrgId: string) {
    const { rows: [org] } = await db.query(
      'select name,kind,status from resq.organizations where id=$1',
      [supplierOrgId],
    );
    if (!org) throw new NotFoundException('Proveedor no encontrado');
    if (org.kind !== 'supplier' || org.status !== 'verified')
      throw new ConflictException('El proveedor debe estar verificado para recibir fondos');
    const { rows } = await db.query(`select w.address from resq.designations d
      join resq.wallets w on w.id=d.wallet_id join resq.profiles p on p.id=d.user_id
      join resq.memberships m on m.user_id=d.user_id and m.organization_id=d.organization_id
      where d.organization_id=$1 and d.active and m.active and m.role='operator'
      and p.active and w.network='testnet'`, [supplierOrgId]);
    if (!rows[0]) throw new ConflictException('El proveedor aprobado no tiene billetera designada en testnet');
    return { label: org.name as string, wallet: rows[0].address as string };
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

  async evidences(user: string, campaignId: string) {
    return this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId);
      const org = await db.query(`select 1 from resq.memberships m join resq.organizations o on o.id=m.organization_id
        join resq.profiles p on p.id=m.user_id where m.user_id=$1 and m.organization_id=$2
        and m.active and m.role='operator' and o.status='verified' and p.active`, [user, campaign.organization_id]);
      if (!org.rows[0]) {
        const chain = await this.state(campaign, await this.beneficiary(db, campaign.organization_id));
        const linked = await db.query(`select 1 from resq.wallets w join resq.profiles p on p.id=w.user_id
          where w.user_id=$1 and w.network='testnet' and w.address=any($2::text[]) and p.active`,
          [user, chain.roles.approvers]);
        if (!linked.rows[0]) throw new ForbiddenException('No tenés permiso para revisar evidencias');
      }
      const result = await db.query(`select id,title,description,file_kind as "fileKind",mime_type as "mimeType",
        public_url as "publicUrl",content_hash as "contentHash",storage_path as "storagePath",review_status as "reviewStatus",
        disbursement_id as "disbursementId",created_at as "createdAt"
        from resq.campaign_evidences where campaign_id=$1 order by created_at desc`, [campaignId]);
      return Promise.all(result.rows.map(async (row) => {
        if (!row.storagePath) return row;
        return { ...row, publicUrl: await this.evidenceLink(row.storagePath as string) };
      }));
    });
  }

  private async evidenceLink(path: string) {
    return this.storage.signObject(path);
  }

  async uploadEvidence(user: string, campaignId: string, title: string, description: string,
    mimeType: 'image/jpeg' | 'image/png' | 'application/pdf', bytes: Buffer) {
    const jpeg = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const pdf = bytes.subarray(0, 5).toString('ascii') === '%PDF-';
    if (!bytes.length || bytes.length > 5 * 1024 * 1024 ||
      !({ 'image/jpeg': jpeg, 'image/png': png, 'application/pdf': pdf })[mimeType])
      throw new BadRequestException('El archivo no corresponde a un JPEG, PNG o PDF válido');
    await this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId);
      await this.identity.requireAccess(db, user, campaign.organization_id, 'manageCampaign',
        { responsibleOrg: campaign.organization_id });
    });
    const path = `${campaignId}/${randomUUID()}`;
    await this.storage.putObject(path, mimeType, bytes);
    try {
      return await this.database.transaction(async (db) => {
        const campaign = await this.campaign(db, campaignId, true);
        await this.identity.requireAccess(db, user, campaign.organization_id, 'manageCampaign',
          { responsibleOrg: campaign.organization_id });
        const id = randomUUID();
        await db.query(`insert into resq.campaign_evidences
          (id,campaign_id,organization_id,title,description,file_kind,mime_type,storage_path,visibility,review_status,created_by)
          values ($1,$2,$3,$4,$5,$6,$7,$8,'private','submitted',$9)`,
          [id, campaignId, campaign.organization_id, title, description,
            mimeType === 'application/pdf' ? 'document' : 'image', mimeType, path, user]);
        return { id };
      });
    } catch (error) {
      // A failed database write must not leave an untracked private upload.
      await this.storage.deleteObject(path);
      throw error;
    }
  }

  async request(user: string, campaignId: string, justification: string, evidenceIds: string[],
    supplierOrgId?: string) {
    // Lock the campaign so concurrent requests cannot create two pending releases.
    return this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId, true);
      if (campaign.demo_auto_release) throw new ConflictException('Esta campaña libera automáticamente en Testnet');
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
      // Opción 1: earmark al proveedor aprobado. El receptor on-chain no cambia;
      // solo se registra quién es el destinatario de la solicitud.
      let recipientLabel = receiver;
      let recipientOrgId: string | null = null;
      let recipientWallet: string | null = null;
      if (supplierOrgId) {
        const supplier = await this.supplierRecipient(db, supplierOrgId);
        recipientLabel = supplier.label;
        recipientOrgId = supplierOrgId;
        recipientWallet = supplier.wallet;
      }
      const evidence = await db.query(`select id from resq.campaign_evidences
        where campaign_id=$1 and organization_id=$2 and id=any($3::uuid[]) and review_status<>'rejected'
          and disbursement_id is null`,
        [campaignId, campaign.organization_id, evidenceIds]);
      if (evidence.rows.length !== evidenceIds.length) throw new BadRequestException('Evidencias inexistentes o rechazadas');
      const id = randomUUID();
      await db.query(`insert into resq.campaign_disbursements
        (id,campaign_id,amount,recipient_label,recipient_org_id,recipient_wallet,justification,requested_by)
        values($1,$2,$3,$4,$5,$6,$7,$8)`,
        [id, campaignId, formatMoney(amount), recipientLabel, recipientOrgId, recipientWallet, justification, user]);
      await db.query(`update resq.campaign_evidences set disbursement_id=$2 where id=any($1::uuid[])`, [evidenceIds, id]);
      await db.query(`insert into resq.campaign_disbursement_events
        (disbursement_id,actor,from_status,to_status,reason)
        values($1,$2,null,'requested','Liberación solicitada con evidencias')`, [id, user]);
      return { id, status: 'requested', amount: formatMoney(amount), receiver, recipientLabel, recipientOrgId,
        recipientWallet, evidenceIds };
    });
  }

  async prepareApproval(user: string, campaignId: string, id: string, approver: string) {
    return this.database.transaction(async (db) => {
      const campaign = await this.campaign(db, campaignId, true);
      await this.activeWallet(db, user, approver);
      const { rows } = await db.query(`select * from resq.campaign_disbursements
        where campaign_id=$1 and id=$2 for update`, [campaignId, id]);
      const release = rows[0];
      if (!release) throw new NotFoundException('Solicitud no encontrada');
      if (release.status !== 'requested' && release.status !== 'in_review') throw new ConflictException('Solicitud no revisable');
      if (release.requested_by === user) throw new ForbiddenException('El solicitante no puede aprobar');
      const chain = await this.state(campaign, await this.beneficiary(db, campaign.organization_id));
      if (!chain.roles.approvers.includes(approver) || approver === chain.roles.receiver ||
        chain.released || chain.dispute.isDisputed || chain.milestones[0].approvals.approvedBy.includes(approver))
        throw new ForbiddenException('Billetera o estado no habilitado para aprobar');
      const existing = await db.query('select * from resq.custody_approval_intents where disbursement_id=$1', [id]);
      if (existing.rows[0]) {
        if (existing.rows[0].approver_address !== approver || existing.rows[0].tx_hash)
          throw new ConflictException('Aprobación ya enviada o preparada para otra billetera');
        // A cancelled wallet prompt can safely use the original XDR; never simulate a second approval.
        return { unsignedXdr: existing.rows[0].unsigned_xdr as string,
          txHash: existing.rows[0].prepared_hash as string };
      }
      const built = await this.tw.buildApproval(campaign.escrow_contract_id!, approver);
      await db.query(`insert into resq.custody_approval_intents
        (disbursement_id,campaign_id,approver_address,unsigned_xdr,prepared_hash) values ($1,$2,$3,$4,$5)`,
        [id, campaignId, approver, built.unsignedXdr, built.txHash]);
      return { unsignedXdr: built.unsignedXdr, txHash: built.txHash };
    });
  }

  async submitApproval(user: string, campaignId: string, id: string, signedXdr: string) {
    return this.database.transaction(async (db) => {
      await this.campaign(db, campaignId, true);
      const { rows } = await db.query(`select i.*,d.status,d.requested_by from resq.custody_approval_intents i
        join resq.campaign_disbursements d on d.id=i.disbursement_id
        where i.disbursement_id=$1 and i.campaign_id=$2 for update of i,d`, [id, campaignId]);
      const intent = rows[0];
      if (!intent) throw new NotFoundException('Aprobación no preparada');
      if (intent.status !== 'requested' && intent.status !== 'in_review') throw new ConflictException('Solicitud no revisable');
      if (intent.requested_by === user || intent.tx_hash) throw new ForbiddenException('Aprobación ya enviada o verificador no independiente');
      await this.activeWallet(db, user, intent.approver_address);
      if (!verifyPreparedTestnetTransaction(intent.unsigned_xdr, signedXdr, intent.approver_address, intent.prepared_hash))
        throw new BadRequestException('La firma no corresponde a la aprobación preparada');
      const receipt = await this.tw.submit(signedXdr);
      if (receipt.txHash.toLowerCase() !== intent.prepared_hash.toLowerCase())
        throw new ServiceUnavailableException('Hash confirmado distinto de la aprobación preparada');
      await db.query('update resq.custody_approval_intents set tx_hash=$2,ledger=$3 where disbursement_id=$1',
        [id, receipt.txHash, receipt.ledger]);
      return { id, status: 'submitted', txHash: receipt.txHash, ledger: receipt.ledger };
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
      const intent = await db.query(`select * from resq.custody_approval_intents
        where disbursement_id=$1 and campaign_id=$2`, [id, campaignId]);
      if (!intent.rows[0]?.tx_hash || intent.rows[0].approver_address !== approver ||
        !(await this.tw.transactionConfirmed(intent.rows[0].tx_hash)))
        throw new ConflictException('La aprobación todavía no está confirmada en Stellar');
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
      if (!reviewer.rows[0]) throw new ForbiddenException('Revisor no coincide con el contrato');
      if (release.recipient_org_id) {
        // Earmark de proveedor: el receptor on-chain sigue siendo la custodia, pero
        // el registro debe seguir apuntando a un proveedor aprobado vigente.
        const supplier = await this.supplierRecipient(db, String(release.recipient_org_id));
        if (supplier.label !== release.recipient_label || supplier.wallet !== release.recipient_wallet)
          throw new ForbiddenException('Proveedor destinatario ya no coincide con el registro');
      } else if (release.recipient_label !== receiver) {
        throw new ForbiddenException('Beneficiario no coincide con el contrato');
      }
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
