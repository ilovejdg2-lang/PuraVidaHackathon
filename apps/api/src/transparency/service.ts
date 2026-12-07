import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  assertPositiveMoney,
  buildTransparencyMetrics,
  canTransitionDisbursement,
  formatMoney,
  isPublicCampaignStatus,
  parseMoney,
  safeExplorerTxUrl,
  stellarExplorerContractUrl,
  trustlessWorkViewerUrl,
  type CampaignStatus,
  type DisbursementStatus,
  type EscrowPrepStatus,
  type MovementType,
  type OrganizationKind,
  type SyncStatus,
} from '@humanitarian-platform/shared';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { capabilities } from '../identity/policy.js';
import { MaterialsService } from '../materials/service.js';
import type {
  CreateDisbursementBody,
  CreateEvidenceBody,
} from './validation.js';

async function activeProfile(db: PoolClient, id: string) {
  await db.query(
    'insert into resq.profiles(id) values ($1) on conflict do nothing',
    [id],
  );
  const { rows } = await db.query(
    'select active from resq.profiles where id=$1 for share',
    [id],
  );
  if (!rows[0]?.active) throw new ForbiddenException('Perfil suspendido');
}

@Injectable()
export class TransparencyService {
  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
    @Inject(IdentityService) private readonly identity: IdentityService,
    @Inject(MaterialsService) private readonly materials: MaterialsService,
  ) {}

  private async requireManager(
    db: PoolClient,
    user: string,
    organizationId: string,
  ) {
    await activeProfile(db, user);
    const { rows } = await db.query(
      `select o.kind from resq.memberships m
       join resq.organizations o on o.id=m.organization_id
       where m.user_id=$1 and m.organization_id=$2 and m.active
         and m.role='operator' and o.status='verified' for share`,
      [user, organizationId],
    );
    const kind = rows[0]?.kind as OrganizationKind | undefined;
    if (!kind || !capabilities[kind].includes('manageCampaign')) {
      throw new ForbiddenException('Sin permiso');
    }
    await this.identity.requireAccess(db, user, organizationId, 'manageCampaign', {
      responsibleOrg: organizationId,
    });
  }

  private async publicCampaign(db: PoolClient, id: string) {
    const { rows } = await db.query(
      `select c.*, o.name as organization_name
       from resq.campaigns c
       join resq.organizations o on o.id=c.organization_id
       where c.id=$1`,
      [id],
    );
    const row = rows[0];
    if (!row || !isPublicCampaignStatus(row.status as CampaignStatus)) {
      throw new NotFoundException('Campaña no disponible');
    }
    return row;
  }

  private async totals(db: PoolClient, campaignId: string) {
    const raised = await db.query(
      `select coalesce(sum(amount),0)::text as value
       from resq.campaign_contributions
       where campaign_id=$1 and status='confirmed' and verified_ledger is not null and not demo`,
      [campaignId],
    );
    const disbursed = await db.query(
      `select coalesce(sum(amount),0)::text as value
       from resq.campaign_disbursements
       where campaign_id=$1 and status='confirmed'`,
      [campaignId],
    );
    const refunded = await db.query(
      `select coalesce(sum(amount),0)::text as value
       from resq.campaign_contributions
       where campaign_id=$1 and status='refunded' and verified_ledger is not null and not demo`,
      [campaignId],
    );
    return {
      raisedConfirmed: formatMoney(parseMoney(raised.rows[0]?.value ?? '0')),
      disbursedConfirmed: formatMoney(
        parseMoney(disbursed.rows[0]?.value ?? '0'),
      ),
      refundedConfirmed: formatMoney(parseMoney(refunded.rows[0]?.value ?? '0')),
    };
  }

  /**
   * Métricas de impacto humanitario, derivadas de las tablas del módulo de
   * transparencia (no financieras): cuánto se pagó a beneficiarios/proveedores
   * y cuánta evidencia aprobada respalda la campaña.
   */
  private async impactCounts(db: PoolClient, campaignId: string) {
    const confirmed = await db.query(
      `select count(*)::int as total
       from resq.campaign_disbursements
       where campaign_id=$1 and status='confirmed'`,
      [campaignId],
    );
    const suppliers = await db.query(
      `select count(*)::int as total
       from resq.campaign_disbursements
       where campaign_id=$1 and status='confirmed'
         and recipient_org_id is not null`,
      [campaignId],
    );
    const evidences = await db.query(
      `select count(*)::int as total
       from resq.campaign_evidences
       where campaign_id=$1 and review_status='approved'`,
      [campaignId],
    );
    return {
      disbursementsConfirmed: confirmed.rows[0]?.total ?? 0,
      suppliersPaid: suppliers.rows[0]?.total ?? 0,
      evidencesApproved: evidences.rows[0]?.total ?? 0,
    };
  }

  private async ensureSync(db: PoolClient, campaignId: string) {
    await db.query(
      `insert into resq.campaign_sync_state(campaign_id, sync_status, last_synced_at, source_note)
       values ($1,'local_only',now(),'Registro local de aportes y desembolsos confirmados')
       on conflict (campaign_id) do update
       set last_synced_at=now(), updated_at=now()`,
      [campaignId],
    );
    const { rows } = await db.query(
      `select sync_status, last_synced_at, last_error, source_note, updated_at
       from resq.campaign_sync_state where campaign_id=$1`,
      [campaignId],
    );
    return rows[0];
  }

  async getTransparency(campaignId: string) {
    return this.database.transaction(async (db) => {
      const campaign = await this.publicCampaign(db, campaignId);
      const totals = await this.totals(db, campaignId);
      const sync = await this.ensureSync(db, campaignId);
      const impact = await this.impactCounts(db, campaignId);
      const metrics = buildTransparencyMetrics({
        ...totals,
        goalAmount: formatMoney(parseMoney(String(campaign.goal_amount))),
        impact,
      });
      const escrowContractId = campaign.escrow_contract_id as string | null;
      let contractExplorer: string | null = null;
      let custodyViewer: string | null = null;
      try {
        if (escrowContractId) {
          contractExplorer = stellarExplorerContractUrl(escrowContractId);
          custodyViewer = trustlessWorkViewerUrl(escrowContractId);
        }
      } catch {
        contractExplorer = null;
        custodyViewer = null;
      }
      const needs = await this.materials.listNeedsForCampaign(
        db,
        campaignId,
      );
      const materials = needs
        .filter((n) => n.kind === 'material' && n.coverage)
        .map((n) => ({
          needId: n.id,
          title: n.title,
          itemLabel: n.itemLabel ?? n.title,
          unit: n.unit ?? 'units',
          requested: n.coverage!.requested,
          committed: n.coverage!.committed,
          received: n.coverage!.received,
          remaining: n.coverage!.remainingForNew,
          distributed: n.coverage!.distributed,
        }));
      return {
        campaign: {
          id: campaign.id,
          name: campaign.name,
          organizationId: campaign.organization_id,
          organizationName: campaign.organization_name,
          location: campaign.location,
          emergencySummary: String(campaign.emergency_description).slice(0, 240),
          beneficiarySummary: String(campaign.beneficiary_description).slice(
            0,
            240,
          ),
          fundPurpose: campaign.fund_purpose,
          status: campaign.status as CampaignStatus,
          escrowStatus: campaign.escrow_status as EscrowPrepStatus,
          escrowContractId,
          assetCode: 'USDC' as const,
          network: 'testnet' as const,
          updatedAt: new Date(campaign.updated_at).toISOString(),
        },
        metrics,
        materials: {
          items: materials,
          note:
            'Los aportes materiales se confirman por la organización en el punto de entrega. No se verifican en Stellar.',
        },
        destination: {
          declaredPurpose: campaign.fund_purpose,
          note:
            'El destino declarado describe la intención de uso. Una transacción confirmada no prueba por sí sola el uso físico de los fondos.',
        },
        links: {
          stellarContract: contractExplorer,
          trustlessWorkViewer: custodyViewer,
        },
        sync: {
          status: sync.sync_status as SyncStatus,
          lastSyncedAt: sync.last_synced_at
            ? new Date(sync.last_synced_at).toISOString()
            : null,
          lastError: sync.last_error,
          sourceNote: sync.source_note,
          financialUpdatedAt: new Date(sync.updated_at).toISOString(),
        },
      };
    });
  }

  async listMovements(
    campaignId: string,
    input: {
      type?: MovementType;
      status?: string;
      page: number;
      pageSize: number;
    },
  ) {
    return this.database.transaction(async (db) => {
      await this.publicCampaign(db, campaignId);
      const params: unknown[] = [campaignId];
      let typeFilter = '';
      if (input.type) {
        params.push(input.type);
        typeFilter = ` and movement_type = $${params.length}`;
      }
      let statusFilter = '';
      if (input.status) {
        params.push(input.status);
        statusFilter = ` and status = $${params.length}`;
      }
      const union = `
        select
          c.id::text as id,
          case
            when c.status = 'refunded' then 'refund'
            else 'donation_custody'
          end::text as movement_type,
          c.amount::text as amount,
          c.asset_code,
          c.status,
          c.network,
          c.tx_hash,
          c.operation_index,
          c.demo,
          coalesce(c.confirmed_at, c.created_at) as occurred_at,
          case
            when c.status = 'refunded' then 'Escrow de la campaña'
            when c.donor_user_id is null then 'Donante anónimo'
            else 'Donante'
          end::text as origin_label,
          case
            when c.status = 'refunded' then 'Donante'
            else 'Escrow de la campaña'
          end::text as destination_label,
          case
            when c.status = 'refunded' then
              'Devolución confirmada. Se resta de la custodia, no de la recaudación histórica.'
            else
              'Aporte al escrow. No se cuenta otra vez como ingreso separado del depósito.'
          end::text as explanation
        from resq.campaign_contributions c
        where c.campaign_id=$1 and c.verified_ledger is not null and not c.demo
        union all
        select
          d.id::text,
          'disbursement'::text,
          d.amount::text,
          d.asset_code,
          d.status,
          d.network,
          d.tx_hash,
          d.operation_index,
          d.demo,
          coalesce(d.confirmed_at, d.submitted_at, d.requested_at),
          'Escrow de la campaña'::text,
          d.recipient_label,
          'Desembolso. La solicitud o aprobación no equivalen a pago confirmado.'::text
        from resq.campaign_disbursements d
        where d.campaign_id=$1
      `;
      const filtered = `
        select * from (${union}) movements
        where 1=1 ${typeFilter} ${statusFilter}
      `;
      const count = await db.query(
        `select count(*)::int as total from (${filtered}) x`,
        params,
      );
      params.push(input.pageSize, (input.page - 1) * input.pageSize);
      const { rows } = await db.query(
        `${filtered}
         order by occurred_at desc, id desc
         limit $${params.length - 1} offset $${params.length}`,
        params,
      );
      return {
        items: rows.map((row) => ({
          id: row.id,
          type: row.movement_type as MovementType,
          amount: formatMoney(parseMoney(String(row.amount))),
          assetCode: row.asset_code,
          status: row.status,
          network: row.network,
          txHash: row.tx_hash,
          operationIndex: row.operation_index,
          demo: row.demo,
          occurredAt: new Date(row.occurred_at).toISOString(),
          originLabel: row.origin_label,
          destinationLabel: row.destination_label,
          explanation: row.explanation,
          explorerUrl: safeExplorerTxUrl(row.tx_hash, 'testnet'),
        })),
        page: input.page,
        pageSize: input.pageSize,
        total: count.rows[0]?.total ?? 0,
      };
    });
  }

  async listDisbursements(campaignId: string) {
    return this.database.transaction(async (db) => {
      await this.publicCampaign(db, campaignId);
      const { rows } = await db.query(
        `select id, amount::text, asset_code, status, recipient_label, recipient_org_id,
                recipient_wallet, justification,
                review_note, network, tx_hash, operation_index, demo,
                requested_at, reviewed_at, submitted_at, confirmed_at
         from resq.campaign_disbursements
         where campaign_id=$1
         order by requested_at desc, id`,
        [campaignId],
      );
      return rows.map((row) => ({
        id: row.id,
        amount: formatMoney(parseMoney(String(row.amount))),
        assetCode: row.asset_code,
        status: row.status as DisbursementStatus,
        recipientLabel: row.recipient_label,
        recipientOrgId: row.recipient_org_id,
        recipientWallet: row.recipient_wallet,
        justification: row.justification,
        reviewNote: row.review_note,
        network: row.network,
        txHash: row.tx_hash,
        operationIndex: row.operation_index,
        demo: row.demo,
        requestedAt: new Date(row.requested_at).toISOString(),
        reviewedAt: row.reviewed_at
          ? new Date(row.reviewed_at).toISOString()
          : null,
        submittedAt: row.submitted_at
          ? new Date(row.submitted_at).toISOString()
          : null,
        confirmedAt: row.confirmed_at
          ? new Date(row.confirmed_at).toISOString()
          : null,
        explorerUrl: safeExplorerTxUrl(row.tx_hash, 'testnet'),
        timelineNote:
          'Aprobada ≠ pagada. Enviada permanece pendiente hasta confirmación en Stellar.',
      }));
    });
  }

  async listPublicEvidences(campaignId: string) {
    return this.database.transaction(async (db) => {
      await this.publicCampaign(db, campaignId);
      const { rows } = await db.query(
        `select e.id, e.title, e.description, e.file_kind, e.mime_type, e.public_url,
                e.content_hash, e.review_status, e.created_at, e.disbursement_id,
                o.name as organization_name
         from resq.campaign_evidences e
         join resq.organizations o on o.id=e.organization_id
         where e.campaign_id=$1
           and e.visibility='public'
           and e.review_status in ('reviewed','approved')
         order by e.created_at desc, e.id`,
        [campaignId],
      );
      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        fileKind: row.file_kind,
        mimeType: row.mime_type,
        publicUrl: row.public_url,
        contentHash: row.content_hash,
        reviewStatus: row.review_status,
        organizationName: row.organization_name,
        disbursementId: row.disbursement_id,
        createdAt: new Date(row.created_at).toISOString(),
        integrityNote: row.content_hash
          ? 'El hash permite comprobar integridad del archivo referido, no la veracidad del contenido.'
          : null,
      }));
    });
  }

  async createDisbursement(
    user: string,
    campaignId: string,
    input: CreateDisbursementBody,
  ) {
    const amount = assertPositiveMoney(input.amount);
    return this.database.transaction(async (db) => {
      const locked = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [campaignId],
      );
      const campaign = locked.rows[0];
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      if (campaign.escrow_contract_id)
        throw new BadRequestException('Las solicitudes de escrow se registran mediante custodia');
      await this.requireManager(db, user, campaign.organization_id);
      const totals = await this.totals(db, campaignId);
      const metrics = buildTransparencyMetrics({
        ...totals,
        goalAmount: formatMoney(parseMoney(String(campaign.goal_amount))),
      });
      if (parseMoney(amount) > parseMoney(metrics.inCustody)) {
        throw new BadRequestException(
          'El monto supera los fondos en custodia registrados',
        );
      }
      const id = randomUUID();
      await db.query(
        `insert into resq.campaign_disbursements(
          id, campaign_id, amount, recipient_label, justification, requested_by, demo
        ) values ($1,$2,$3::numeric,$4,$5,$6,$7)`,
        [
          id,
          campaignId,
          amount,
          input.recipientLabel,
          input.justification,
          user,
          input.demo,
        ],
      );
      await db.query(
        `insert into resq.campaign_disbursement_events(disbursement_id, actor, from_status, to_status, reason)
         values ($1,$2,null,'requested','Solicitud registrada')`,
        [id, user],
      );
      await db.query(
        `insert into resq.audit(actor, action, subject, reason, detail)
         values ($1,'disbursement.create',$2,'Solicitud de desembolso',$3::jsonb)`,
        [user, id, JSON.stringify({ campaignId, amount })],
      );
      return { id };
    });
  }

  async transitionDisbursement(
    user: string,
    campaignId: string,
    disbursementId: string,
    status: DisbursementStatus,
    reason: string,
    reviewNote?: string,
  ) {
    return this.database.transaction(async (db) => {
      const campaign = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [campaignId],
      );
      if (!campaign.rows[0]) throw new NotFoundException('Campaña no encontrada');
      if (campaign.rows[0].escrow_contract_id)
        throw new BadRequestException('La revisión de escrow se realiza mediante custodia');
      await this.requireManager(db, user, campaign.rows[0].organization_id);
      const locked = await db.query(
        `select * from resq.campaign_disbursements
         where id=$1 and campaign_id=$2 for update`,
        [disbursementId, campaignId],
      );
      const row = locked.rows[0];
      if (!row) throw new NotFoundException('Desembolso no encontrado');
      const from = row.status as DisbursementStatus;
      if (!canTransitionDisbursement(from, status)) {
        throw new BadRequestException(`No se puede pasar de ${from} a ${status}`);
      }
      if (status === 'confirmed') {
        throw new BadRequestException(
          'Usá el endpoint de confirmación on-chain para marcar un desembolso como pagado',
        );
      }
      await db.query(
        `update resq.campaign_disbursements
         set status=$3,
             review_note=coalesce($4, review_note),
             reviewed_by=case when $3 in ('approved','rejected','in_review') then $5 else reviewed_by end,
             reviewed_at=case when $3 in ('approved','rejected','in_review') then now() else reviewed_at end,
             submitted_at=case when $3='submitted' then now() else submitted_at end,
             updated_at=now()
         where id=$1 and campaign_id=$2`,
        [disbursementId, campaignId, status, reviewNote ?? null, user],
      );
      await db.query(
        `insert into resq.campaign_disbursement_events(disbursement_id, actor, from_status, to_status, reason)
         values ($1,$2,$3,$4,$5)`,
        [disbursementId, user, from, status, reason],
      );
      return { id: disbursementId, status };
    });
  }

  async confirmDisbursement(
    user: string,
    campaignId: string,
    disbursementId: string,
    txHash: string,
    operationIndex: number,
    reason: string,
  ) {
    return this.database.transaction(async (db) => {
      const campaign = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [campaignId],
      );
      if (!campaign.rows[0]) throw new NotFoundException('Campaña no encontrada');
      if (campaign.rows[0].escrow_contract_id)
        throw new BadRequestException('El pago de escrow requiere confirmación on-chain mediante custodia');
      await this.requireManager(db, user, campaign.rows[0].organization_id);
      const locked = await db.query(
        `select * from resq.campaign_disbursements
         where id=$1 and campaign_id=$2 for update`,
        [disbursementId, campaignId],
      );
      const row = locked.rows[0];
      if (!row) throw new NotFoundException('Desembolso no encontrado');
      const from = row.status as DisbursementStatus;
      if (from !== 'submitted' && from !== 'approved') {
        throw new BadRequestException(
          'Solo se confirma un desembolso aprobado o ya enviado a la red',
        );
      }
      try {
        await db.query(
          `update resq.campaign_disbursements
           set status='confirmed', tx_hash=$3, operation_index=$4,
               submitted_at=coalesce(submitted_at, now()),
               confirmed_at=now(), updated_at=now()
           where id=$1 and campaign_id=$2`,
          [disbursementId, campaignId, txHash, operationIndex],
        );
      } catch (error) {
        if (
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === '23505'
        ) {
          throw new ConflictException('Esa operación on-chain ya fue registrada');
        }
        throw error;
      }
      await db.query(
        `insert into resq.campaign_disbursement_events(disbursement_id, actor, from_status, to_status, reason)
         values ($1,$2,$3,'confirmed',$4)`,
        [disbursementId, user, from, reason],
      );
      await this.ensureSync(db, campaignId);
      return {
        id: disbursementId,
        status: 'confirmed' as const,
        explorerUrl: safeExplorerTxUrl(txHash, 'testnet'),
      };
    });
  }

  async createEvidence(
    user: string,
    campaignId: string,
    input: CreateEvidenceBody,
  ) {
    return this.database.transaction(async (db) => {
      const campaign = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [campaignId],
      );
      if (!campaign.rows[0]) throw new NotFoundException('Campaña no encontrada');
      await this.requireManager(db, user, campaign.rows[0].organization_id);
      if (input.disbursementId) {
        const linked = await db.query(
          `select 1 from resq.campaign_disbursements where id=$1 and campaign_id=$2`,
          [input.disbursementId, campaignId],
        );
        if (!linked.rows[0]) {
          throw new BadRequestException('El desembolso no pertenece a la campaña');
        }
      }
      if (input.visibility === 'public' && input.reviewStatus === 'submitted') {
        throw new BadRequestException(
          'Una evidencia pública debe estar revisada o aprobada antes de publicarse',
        );
      }
      if (
        (input.fileKind === 'image' || input.fileKind === 'document') &&
        !input.publicUrl &&
        input.visibility === 'public'
      ) {
        throw new BadRequestException(
          'Las evidencias públicas de archivo requieren una URL HTTPS',
        );
      }
      const id = randomUUID();
      await db.query(
        `insert into resq.campaign_evidences(
          id, campaign_id, disbursement_id, organization_id, title, description,
          file_kind, mime_type, public_url, content_hash, visibility, review_status, created_by
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          id,
          campaignId,
          input.disbursementId ?? null,
          campaign.rows[0].organization_id,
          input.title,
          input.description,
          input.fileKind,
          input.mimeType ?? null,
          input.publicUrl ?? null,
          input.contentHash ?? null,
          input.visibility,
          input.reviewStatus,
          user,
        ],
      );
      return { id };
    });
  }

  async markSyncError(campaignId: string, message: string) {
    return this.database.transaction(async (db) => {
      await this.publicCampaign(db, campaignId);
      await db.query(
        `insert into resq.campaign_sync_state(campaign_id, sync_status, last_error, last_synced_at, source_note)
         values ($1,'error',$2,now(),'Registro local conservado; falló la actualización externa')
         on conflict (campaign_id) do update
         set sync_status='error', last_error=$2, updated_at=now()`,
        [campaignId, message],
      );
      return { ok: true };
    });
  }
}
