import { Inject, Injectable, Logger, ServiceUnavailableException, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { parseMoney } from '@humanitarian-platform/shared';
import { signPreparedTestnetTransaction, testnetSignerAddress } from '@humanitarian-platform/stellar';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { demoEscrowRoles } from './demo-roles.js';
import { TrustlessWork, USDC_ISSUER } from './trustless-work.js';

type Stage = 'ready' | 'approval_pending' | 'release_pending' | 'confirmed' | 'failed';
type Row = {
  campaign_id: string; contract_id: string; status: Stage;
  approval_xdr: string | null; approval_hash: string | null;
  release_xdr: string | null; release_hash: string | null;
};

/** Testnet-only, server-held demo actors. Never treat these as independent reviewers. */
@Injectable()
export class AutoReleaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AutoReleaseService.name);
  private readonly enabled = process.env.ESCROW_AUTO_RELEASE_TESTNET === 'true';
  private timer?: NodeJS.Timeout;
  private running = false;
  private approverSecret = '';
  private releaseSecret = '';

  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
    @Inject(TrustlessWork) private readonly tw: TrustlessWork,
    @Inject(IdentityService) private readonly identity: IdentityService,
  ) {}

  onModuleInit() {
    if (!this.enabled) return;
    const roles = demoEscrowRoles();
    this.approverSecret = process.env.ESCROW_DEMO_APPROVER_SECRET ?? '';
    this.releaseSecret = process.env.ESCROW_DEMO_RELEASE_SIGNER_SECRET ?? '';
    try {
      if (testnetSignerAddress(this.approverSecret) !== roles.approver ||
          testnetSignerAddress(this.releaseSecret) !== roles.releaseSigner)
        throw new Error('role address mismatch');
    } catch {
      throw new ServiceUnavailableException('Testnet demo role signing keys do not match configured public addresses');
    }
    this.timer = setInterval(() => { void this.tick(); }, 30_000);
    this.timer.unref();
    void this.tick();
  }

  onModuleDestroy() { clearInterval(this.timer); }

  isEnabled() { return this.enabled; }

  async status(user: string, campaignId: string) {
    return this.database.transaction(async (db) => {
      const { rows: [campaign] } = await db.query(
        'select demo_auto_release,organization_id from resq.campaigns where id=$1', [campaignId]);
      if (!campaign) return { enabled: false as const };
      await this.identity.requireAccess(db, user, campaign.organization_id, 'manageCampaign',
        { responsibleOrg: campaign.organization_id });
      if (!this.enabled || !campaign.demo_auto_release) return { enabled: false as const };
      const { rows: [row] } = await db.query(
        'select status,approval_hash,release_hash,last_error from resq.testnet_auto_releases where campaign_id=$1', [campaignId]);
      return { enabled: true as const, status: row?.status ?? 'waiting_for_goal',
        approvalHash: row?.approval_hash ?? null, releaseHash: row?.release_hash ?? null,
        error: row?.last_error ?? null };
    });
  }

  async tick() {
    if (!this.enabled || this.running) return;
    this.running = true;
    try {
      const campaigns = await this.database.transaction(async (db) => {
        const { rows } = await db.query<{ id: string }>(`select c.id from resq.campaigns c
          join resq.campaign_escrow_deployments d on d.campaign_id=c.id and d.confirmed_at is not null
          left join resq.testnet_auto_releases a on a.campaign_id=c.id
          where c.demo_auto_release and c.status in ('active','closed') and c.escrow_status='ready' and c.escrow_contract_id=d.contract_id
          and (a.status in ('ready','approval_pending','release_pending') or
            (a.campaign_id is null and
              (select coalesce(sum(x.amount),0) from resq.campaign_contributions x
                where x.campaign_id=c.id and x.status='confirmed' and x.verified_ledger is not null
                  and x.escrow_contract_id=d.contract_id and not x.demo) >= c.goal_amount))
          order by c.id limit 30`);
        return rows;
      });
      for (const { id } of campaigns) {
        try { await this.advance(id); }
        catch (error) {
          this.logger.warn(`Testnet auto-release ${id}: ${error instanceof Error ? error.message : String(error)}`);
          await this.database.transaction((db) => db.query(
            'update resq.testnet_auto_releases set last_error=$2,updated_at=now() where campaign_id=$1',
            [id, error instanceof Error ? error.message.slice(0, 300) : 'Operation failed'],
          )).catch((dbError) => this.logger.error('Failed to record auto-release error', dbError));
        }
      }
    } catch (error) {
      this.logger.error('Unable to reconcile automatic Testnet releases', error);
    } finally { this.running = false; }
  }

  private async advance(campaignId: string) {
    // The database lock serializes multiple API workers and manual custody requests.
    await this.database.transaction(async (db) => {
      const { rows: [campaign] } = await db.query(`select c.id,c.organization_id,c.escrow_contract_id,c.goal_amount::text,
        d.signer_address,d.approver_address,d.release_signer_address
        from resq.campaigns c join resq.campaign_escrow_deployments d on d.campaign_id=c.id
        where c.id=$1 and c.demo_auto_release and c.status in ('active','closed')
          and c.escrow_status='ready' and c.escrow_contract_id=d.contract_id for update of c`, [campaignId]);
      if (!campaign) return;
      const { rows: [row] } = await db.query<Row>(
        'select * from resq.testnet_auto_releases where campaign_id=$1 for update', [campaignId]);
      const roles = demoEscrowRoles();
      if (campaign.approver_address !== roles.approver || campaign.release_signer_address !== roles.releaseSigner)
        throw new Error('Escrow roles no longer match configured signing accounts');
      const contractId = campaign.escrow_contract_id as string;
      if (!row) {
        const { rows: [funding] } = await db.query(`select coalesce(sum(amount),0)::text as confirmed
          from resq.campaign_contributions where campaign_id=$1 and status='confirmed'
          and verified_ledger is not null and escrow_contract_id=$2 and not demo`, [campaignId, contractId]);
        if (parseMoney(funding.confirmed as string) < parseMoney(campaign.goal_amount as string)) return;
        const { rows: [pending] } = await db.query(`select 1 from resq.campaign_disbursements
          where campaign_id=$1 and status in ('requested','in_review','approved','submitted','confirmed') limit 1`, [campaignId]);
        if (pending) return;
        const chain = await this.tw.state(contractId);
        const balance = parseMoney(await this.tw.balance(contractId));
        const target = parseMoney(campaign.goal_amount as string);
        if (balance !== target || parseMoney(String(chain.amount)) !== target || chain.released ||
            chain.dispute.isDisputed || chain.contractId !== contractId || chain.engagementId !== campaignId ||
            chain.roles.receiver !== campaign.signer_address ||
            !chain.roles.approvers.includes(roles.approver) || !chain.roles.releaseSigners.includes(roles.releaseSigner) ||
            chain.trustline.symbol !== 'USDC' || chain.trustline.address !== USDC_ISSUER) return;
        await db.query(`insert into resq.testnet_auto_releases (campaign_id,contract_id,status)
          values ($1,$2,'ready') on conflict (campaign_id) do nothing`, [campaignId, contractId]);
        return;
      }
      if (row.status === 'ready') {
        const chain = await this.tw.state(contractId);
        if (chain.released || chain.dispute.isDisputed || chain.milestones[0]?.approvals.approvalCount !== 0 ||
            parseMoney(await this.tw.balance(contractId)) !== parseMoney(campaign.goal_amount as string)) return;
        const prepared = await this.tw.buildApproval(contractId, roles.approver);
        const signed = signPreparedTestnetTransaction(prepared.unsignedXdr, prepared.txHash, roles.approver, this.approverSecret);
        await db.query(`update resq.testnet_auto_releases set status='approval_pending',approval_xdr=$2,
          approval_hash=$3,last_error=null,updated_at=now() where campaign_id=$1`, [campaignId, signed, prepared.txHash]);
      } else if (row.status === 'approval_pending' && row.approval_hash && row.approval_xdr) {
        if (!(await this.tw.transactionConfirmed(row.approval_hash))) {
          const receipt = await this.tw.submit(row.approval_xdr);
          if (receipt.txHash.toLowerCase() !== row.approval_hash.toLowerCase())
            throw new Error('Approval submission returned a different transaction hash');
          return;
        }
        const chain = await this.tw.state(contractId);
        if (!chain.milestones[0]?.approvals.approvedBy.includes(roles.approver) ||
            chain.milestones[0].approvals.approvalCount < chain.milestones[0].approvals.target ||
            chain.released || chain.dispute.isDisputed ||
            parseMoney(await this.tw.balance(contractId)) !== parseMoney(campaign.goal_amount as string)) return;
        const prepared = await this.tw.buildRelease(contractId, roles.releaseSigner);
        const signed = signPreparedTestnetTransaction(prepared.unsignedXdr, prepared.txHash, roles.releaseSigner, this.releaseSecret);
        await db.query(`update resq.testnet_auto_releases set status='release_pending',release_xdr=$2,
          release_hash=$3,last_error=null,updated_at=now() where campaign_id=$1`, [campaignId, signed, prepared.txHash]);
      } else if (row.status === 'release_pending' && row.release_hash && row.release_xdr) {
        if (!(await this.tw.transactionConfirmed(row.release_hash))) {
          const receipt = await this.tw.submit(row.release_xdr);
          if (receipt.txHash.toLowerCase() !== row.release_hash.toLowerCase())
            throw new Error('Release submission returned a different transaction hash');
          return;
        }
        const chain = await this.tw.state(contractId);
        if (!chain.released) return;
        await db.query(`update resq.testnet_auto_releases set status='confirmed',confirmed_at=now(),
          last_error=null,updated_at=now() where campaign_id=$1`, [campaignId]);
      }
    });
  }
}
