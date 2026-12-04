import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  acceptsDonations,
  assertPositiveMoney,
  buildCampaignProgress,
  canTransitionCampaignStatus,
  donationBlockReason,
  formatMoney,
  isPublicCampaignStatus,
  parseMoney,
  type CampaignDetail,
  type CampaignStatus,
  type CampaignSummary,
  type EscrowPrepStatus,
  type OrganizationKind,
} from '@humanitarian-platform/shared';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { capabilities } from '../identity/policy.js';
import type {
  CreateCampaignBody,
  UpdateCampaignBody,
} from './validation.js';

type CampaignRow = {
  id: string;
  organization_id: string;
  organization_name: string;
  name: string;
  emergency_description: string;
  fund_purpose: string;
  beneficiary_description: string;
  beneficiary_count: number | null;
  beneficiary_unit: 'people' | 'families' | null;
  location: string;
  goal_amount: string;
  asset_code: 'USDC';
  status: CampaignStatus;
  escrow_status: EscrowPrepStatus;
  escrow_contract_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  raised_confirmed: string | null;
};

async function activeProfile(db: PoolClient, id: string) {
  await db.query(
    'insert into resq.profiles(id) values ($1) on conflict do nothing',
    [id],
  );
  const { rows } = await db.query(
    'select active, platform_admin from resq.profiles where id=$1 for share',
    [id],
  );
  if (!rows[0]?.active) throw new ForbiddenException('Perfil suspendido');
  return rows[0];
}

function summarize(row: CampaignRow): CampaignSummary {
  const raised = formatMoney(parseMoney(row.raised_confirmed ?? '0'));
  const goal = formatMoney(parseMoney(String(row.goal_amount)));
  const flags = {
    status: row.status,
    escrowStatus: row.escrow_status,
  };
  return {
    id: row.id,
    name: row.name,
    organizationId: row.organization_id,
    organizationName: row.organization_name,
    location: row.location,
    emergencySummary: row.emergency_description.slice(0, 180),
    status: row.status,
    escrowStatus: row.escrow_status,
    goalAmount: goal,
    raisedConfirmed: raised,
    assetCode: 'USDC',
    progress: buildCampaignProgress(raised, goal),
    acceptsDonations: acceptsDonations(flags),
    donationBlockReason: donationBlockReason(flags),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function detail(row: CampaignRow): CampaignDetail {
  return {
    ...summarize(row),
    emergencyDescription: row.emergency_description,
    fundPurpose: row.fund_purpose,
    beneficiaryDescription: row.beneficiary_description,
    beneficiaryCount: row.beneficiary_count,
    beneficiaryUnit: row.beneficiary_unit,
    escrowContractId: row.escrow_contract_id,
    createdAt: new Date(row.created_at).toISOString(),
    createdBy: row.created_by,
  };
}

const campaignSelect = `
  select c.id, c.organization_id, o.name as organization_name, c.name,
    c.emergency_description, c.fund_purpose, c.beneficiary_description,
    c.beneficiary_count, c.beneficiary_unit, c.location, c.goal_amount::text,
    c.asset_code, c.status, c.escrow_status, c.escrow_contract_id,
    c.created_by, c.created_at, c.updated_at,
    coalesce((
      select sum(x.amount)::text from resq.campaign_contributions x
      where x.campaign_id = c.id and x.status = 'confirmed'
    ), '0') as raised_confirmed
  from resq.campaigns c
  join resq.organizations o on o.id = c.organization_id
`;

@Injectable()
export class CampaignsService {
  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
    @Inject(IdentityService) private readonly identity: IdentityService,
  ) {}

  private async requireCampaignManager(
    db: PoolClient,
    user: string,
    organizationId: string,
  ) {
    await activeProfile(db, user);
    const { rows } = await db.query(
      `select o.kind from resq.memberships m
       join resq.organizations o on o.id = m.organization_id
       where m.user_id=$1 and m.organization_id=$2 and m.active
         and m.role='operator' and o.status='verified' for share`,
      [user, organizationId],
    );
    const kind = rows[0]?.kind as OrganizationKind | undefined;
    if (!kind || !capabilities[kind].includes('manageCampaign')) {
      throw new ForbiddenException('Sin permiso para gestionar campañas');
    }
    await this.identity.requireAccess(db, user, organizationId, 'manageCampaign', {
      responsibleOrg: organizationId,
    });
    return kind;
  }

  async create(user: string, input: CreateCampaignBody) {
    const goal = assertPositiveMoney(input.goalAmount);
    return this.database.transaction(async (db) => {
      await this.requireCampaignManager(db, user, input.organizationId);
      const id = randomUUID();
      await db.query(
        `insert into resq.campaigns(
          id, organization_id, name, emergency_description, fund_purpose,
          beneficiary_description, beneficiary_count, beneficiary_unit, location,
          goal_amount, created_by, updated_by
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::numeric,$11,$11)`,
        [
          id,
          input.organizationId,
          input.name,
          input.emergencyDescription,
          input.fundPurpose,
          input.beneficiaryDescription,
          input.beneficiaryCount ?? null,
          input.beneficiaryUnit ?? null,
          input.location,
          goal,
          user,
        ],
      );
      await db.query(
        `insert into resq.campaign_status_events(campaign_id, actor, from_status, to_status, reason)
         values ($1,$2,null,'draft','Creación de campaña')`,
        [id, user],
      );
      await db.query(
        `insert into resq.audit(actor, action, subject, reason, detail)
         values ($1,'campaign.create',$2,'Creación de campaña',$3::jsonb)`,
        [user, id, JSON.stringify({ organizationId: input.organizationId })],
      );
      return this.getOwned(db, id, user);
    });
  }

  async listPublic(input: {
    q?: string;
    status?: 'active' | 'paused' | 'closed';
    page: number;
    pageSize: number;
  }) {
    return this.database.transaction(async (db) => {
      const statuses = input.status
        ? [input.status]
        : (['active', 'paused', 'closed'] as const);
      const params: unknown[] = [statuses];
      let filter = `c.status = any($1::text[])`;
      if (input.q) {
        params.push(`%${input.q}%`);
        filter += ` and (c.name ilike $${params.length} or c.location ilike $${params.length})`;
      }
      const count = await db.query(
        `select count(*)::int as total from resq.campaigns c where ${filter}`,
        params,
      );
      const total = count.rows[0]?.total ?? 0;
      params.push(input.pageSize, (input.page - 1) * input.pageSize);
      const { rows } = await db.query(
        `${campaignSelect} where ${filter}
         order by c.updated_at desc, c.id
         limit $${params.length - 1} offset $${params.length}`,
        params,
      );
      return {
        items: (rows as CampaignRow[]).map(summarize),
        page: input.page,
        pageSize: input.pageSize,
        total,
      };
    });
  }

  async getPublic(id: string) {
    return this.database.transaction(async (db) => {
      const { rows } = await db.query(`${campaignSelect} where c.id=$1`, [id]);
      const row = rows[0] as CampaignRow | undefined;
      if (!row || !isPublicCampaignStatus(row.status)) {
        throw new NotFoundException('Campaña no disponible');
      }
      return detail(row);
    });
  }

  async listMine(user: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const { rows } = await db.query(
        `${campaignSelect}
         where exists (
           select 1 from resq.memberships m
           where m.organization_id = c.organization_id
             and m.user_id = $1 and m.active
         )
         order by c.updated_at desc, c.id`,
        [user],
      );
      return (rows as CampaignRow[]).map(detail);
    });
  }

  async getMine(user: string, id: string) {
    return this.database.transaction((db) => this.getOwned(db, id, user));
  }

  private async getOwned(db: PoolClient, id: string, user: string) {
    const { rows } = await db.query(`${campaignSelect} where c.id=$1`, [id]);
    const row = rows[0] as CampaignRow | undefined;
    if (!row) throw new NotFoundException('Campaña no encontrada');
    const membership = await db.query(
      `select 1 from resq.memberships
       where organization_id=$1 and user_id=$2 and active`,
      [row.organization_id, user],
    );
    if (!membership.rows[0]) {
      throw new ForbiddenException('No podés administrar esta campaña');
    }
    return detail(row);
  }

  async update(user: string, id: string, input: UpdateCampaignBody) {
    return this.database.transaction(async (db) => {
      const locked = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [id],
      );
      const campaign = locked.rows[0];
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      await this.requireCampaignManager(db, user, campaign.organization_id);

      const raised = await db.query(
        `select coalesce(sum(amount),0)::text as raised
         from resq.campaign_contributions
         where campaign_id=$1 and status='confirmed'`,
        [id],
      );
      const raisedUnits = parseMoney(raised.rows[0]?.raised ?? '0');
      if (input.goalAmount != null && raisedUnits > 0n) {
        const nextGoal = parseMoney(assertPositiveMoney(input.goalAmount));
        if (nextGoal < raisedUnits) {
          throw new BadRequestException(
            'La meta no puede quedar por debajo de lo ya recaudado confirmado',
          );
        }
      }
      if (
        (campaign.status === 'closed' || campaign.status === 'cancelled') &&
        Object.keys(input).length > 0
      ) {
        throw new BadRequestException(
          'Una campaña cerrada o cancelada no se puede editar',
        );
      }

      const next = {
        name: input.name ?? campaign.name,
        emergency_description:
          input.emergencyDescription ?? campaign.emergency_description,
        fund_purpose: input.fundPurpose ?? campaign.fund_purpose,
        beneficiary_description:
          input.beneficiaryDescription ?? campaign.beneficiary_description,
        beneficiary_count:
          input.beneficiaryCount !== undefined
            ? input.beneficiaryCount
            : campaign.beneficiary_count,
        beneficiary_unit:
          input.beneficiaryUnit !== undefined
            ? input.beneficiaryUnit
            : campaign.beneficiary_unit,
        location: input.location ?? campaign.location,
        goal_amount:
          input.goalAmount != null
            ? assertPositiveMoney(input.goalAmount)
            : String(campaign.goal_amount),
      };

      await db.query(
        `update resq.campaigns set
          name=$2, emergency_description=$3, fund_purpose=$4,
          beneficiary_description=$5, beneficiary_count=$6, beneficiary_unit=$7,
          location=$8, goal_amount=$9::numeric, updated_by=$10, updated_at=now()
         where id=$1`,
        [
          id,
          next.name,
          next.emergency_description,
          next.fund_purpose,
          next.beneficiary_description,
          next.beneficiary_count,
          next.beneficiary_unit,
          next.location,
          next.goal_amount,
          user,
        ],
      );
      await db.query(
        `insert into resq.audit(actor, action, subject, reason, detail)
         values ($1,'campaign.update',$2,'Actualización de campaña',$3::jsonb)`,
        [user, id, JSON.stringify({ fields: Object.keys(input) })],
      );
      return this.getOwned(db, id, user);
    });
  }

  async transition(
    user: string,
    id: string,
    status: CampaignStatus,
    reason: string,
  ) {
    return this.database.transaction(async (db) => {
      const locked = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [id],
      );
      const campaign = locked.rows[0];
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      await this.requireCampaignManager(db, user, campaign.organization_id);
      const from = campaign.status as CampaignStatus;
      if (!canTransitionCampaignStatus(from, status)) {
        throw new BadRequestException(
          `No se puede pasar de ${from} a ${status}`,
        );
      }
      if (status === 'active' && campaign.escrow_status !== 'ready') {
        // Allowed to publish, but donations stay blocked until escrow is ready.
      }
      await db.query(
        `update resq.campaigns set status=$2, updated_by=$3, updated_at=now() where id=$1`,
        [id, status, user],
      );
      await db.query(
        `insert into resq.campaign_status_events(campaign_id, actor, from_status, to_status, reason)
         values ($1,$2,$3,$4,$5)`,
        [id, user, from, status, reason],
      );
      await db.query(
        `insert into resq.audit(actor, action, subject, reason, detail)
         values ($1,'campaign.status',$2,$3,$4::jsonb)`,
        [user, id, reason, JSON.stringify({ from, to: status })],
      );
      return this.getOwned(db, id, user);
    });
  }

  async updateEscrow(
    user: string,
    id: string,
    escrowStatus: EscrowPrepStatus,
    escrowContractId?: string | null,
  ) {
    return this.database.transaction(async (db) => {
      const locked = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [id],
      );
      const campaign = locked.rows[0];
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      await this.requireCampaignManager(db, user, campaign.organization_id);
      if (escrowStatus === 'ready' && !escrowContractId?.trim()) {
        throw new BadRequestException(
          'Para marcar el escrow como listo necesitás el contractId',
        );
      }
      await db.query(
        `update resq.campaigns
         set escrow_status=$2,
             escrow_contract_id=coalesce($3, escrow_contract_id),
             updated_by=$4, updated_at=now()
         where id=$1`,
        [id, escrowStatus, escrowContractId?.trim() ?? null, user],
      );
      await db.query(
        `insert into resq.audit(actor, action, subject, reason, detail)
         values ($1,'campaign.escrow',$2,'Actualización de escrow',$3::jsonb)`,
        [
          user,
          id,
          JSON.stringify({ escrowStatus, escrowContractId }),
        ],
      );
      return this.getOwned(db, id, user);
    });
  }

  async recordContribution(
    user: string,
    campaignId: string,
    input: {
      amount: string;
      status: 'pending' | 'confirmed' | 'failed' | 'refunded';
      txHash?: string | null;
      operationIndex: number;
      demo: boolean;
    },
  ) {
    const amount = assertPositiveMoney(input.amount);
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const locked = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [campaignId],
      );
      const campaign = locked.rows[0];
      if (!campaign) throw new NotFoundException('Campaña no encontrada');

      if (input.status === 'confirmed') {
        if (!input.txHash?.trim()) {
          throw new BadRequestException(
            'Un aporte confirmado requiere hash de transacción',
          );
        }
        if (
          campaign.status !== 'active' ||
          campaign.escrow_status !== 'ready'
        ) {
          throw new BadRequestException(
            donationBlockReason({
              status: campaign.status,
              escrowStatus: campaign.escrow_status,
            }) ?? 'La campaña no admite aportes',
          );
        }
      }

      const id = randomUUID();
      try {
        await db.query(
          `insert into resq.campaign_contributions(
            id, campaign_id, donor_user_id, amount, status, tx_hash,
            operation_index, demo, recorded_by, confirmed_at
          ) values ($1,$2,$3,$4::numeric,$5,$6,$7,$8,$9,$10)`,
          [
            id,
            campaignId,
            user,
            amount,
            input.status,
            input.txHash?.trim() ?? null,
            input.operationIndex,
            input.demo,
            user,
            input.status === 'confirmed' ? new Date().toISOString() : null,
          ],
        );
      } catch (error) {
        if (
          error &&
          typeof error === 'object' &&
          'code' in error &&
          error.code === '23505'
        ) {
          throw new ConflictException(
            'Esa operación on-chain ya fue registrada',
          );
        }
        throw error;
      }
      return this.getPublicIfAllowed(db, campaignId, campaign.status);
    });
  }

  private async getPublicIfAllowed(
    db: PoolClient,
    id: string,
    status: CampaignStatus,
  ) {
    const { rows } = await db.query(`${campaignSelect} where c.id=$1`, [id]);
    const row = rows[0] as CampaignRow | undefined;
    if (!row) throw new NotFoundException('Campaña no encontrada');
    if (!isPublicCampaignStatus(status) && !isPublicCampaignStatus(row.status)) {
      return detail(row);
    }
    return detail(row);
  }

  async assertAcceptsDonations(campaignId: string) {
    return this.database.transaction(async (db) => {
      const { rows } = await db.query(
        `select status, escrow_status from resq.campaigns where id=$1`,
        [campaignId],
      );
      const row = rows[0];
      if (!row || !isPublicCampaignStatus(row.status)) {
        throw new NotFoundException('Campaña no disponible');
      }
      const reason = donationBlockReason({
        status: row.status,
        escrowStatus: row.escrow_status,
      });
      if (reason) throw new BadRequestException(reason);
      return true;
    });
  }
}
