import {
  BadRequestException,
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
  isLatamCountryCode,
  isPublicCampaignStatus,
  parseMoney,
  type CampaignDetail,
  type CampaignStatus,
  type CampaignSummary,
  type EscrowPrepStatus,
  type HelperSubdivision,
  type LatamCountryCode,
  type OrganizationKind,
} from '@humanitarian-platform/shared';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { capabilities } from '../identity/policy.js';
import { MaterialsService } from '../materials/service.js';
import { TrackingService } from '../materials/tracking.service.js';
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
  country_code: string | null;
  subdivision_code: string | null;
  subdivision_label: string | null;
  helper_countries: string[] | null;
  helper_subdivisions: HelperSubdivision[] | string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  goal_amount: string;
  asset_code: 'USDC';
  status: CampaignStatus;
  escrow_status: EscrowPrepStatus;
  escrow_contract_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  raised_confirmed: string | null;
  donation_escrow_authorized: boolean;
};

function parseHelperCountries(value: string[] | null): LatamCountryCode[] {
  if (!value?.length) return [];
  return value.filter(isLatamCountryCode);
}

function parseHelperSubdivisions(
  value: HelperSubdivision[] | string | null,
): HelperSubdivision[] {
  if (value == null) return [];
  const rows =
    typeof value === 'string'
      ? (JSON.parse(value) as HelperSubdivision[])
      : value;
  if (!Array.isArray(rows)) return [];
  return rows.filter(
    (row) =>
      row &&
      isLatamCountryCode(row.countryCode) &&
      typeof row.code === 'string' &&
      typeof row.label === 'string',
  ) as HelperSubdivision[];
}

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
  const countryCode =
    row.country_code && isLatamCountryCode(row.country_code)
      ? row.country_code
      : null;
  return {
    id: row.id,
    name: row.name,
    organizationId: row.organization_id,
    organizationName: row.organization_name,
    location: row.location,
    countryCode,
    subdivisionCode: row.subdivision_code ?? null,
    subdivisionLabel: row.subdivision_label ?? null,
    helperCountries: parseHelperCountries(row.helper_countries),
    helperSubdivisions: parseHelperSubdivisions(row.helper_subdivisions),
    latitude:
      row.latitude == null || row.latitude === ''
        ? null
        : Number(row.latitude),
    longitude:
      row.longitude == null || row.longitude === ''
        ? null
        : Number(row.longitude),
    emergencySummary: row.emergency_description.slice(0, 180),
    status: row.status,
    escrowStatus: row.escrow_status,
    goalAmount: goal,
    raisedConfirmed: raised,
    assetCode: 'USDC',
    progress: buildCampaignProgress(raised, goal),
    acceptsDonations: acceptsDonations(flags) && row.donation_escrow_authorized,
    donationBlockReason: donationBlockReason({
      ...flags,
      donationAuthorized: row.donation_escrow_authorized,
    }),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function detail(
  row: CampaignRow,
  needs: CampaignDetail['needs'] = [],
): CampaignDetail {
  const economic = needs.find((n) => n.kind === 'economic' && n.status === 'active');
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
    needs,
    economicNeedId: economic?.id ?? null,
  };
}

const campaignSelect = `
  select c.id, c.organization_id, o.name as organization_name, c.name,
    c.emergency_description, c.fund_purpose, c.beneficiary_description,
    c.beneficiary_count, c.beneficiary_unit, c.location,
    c.country_code, c.subdivision_code, c.subdivision_label,
    c.helper_countries, c.helper_subdivisions,
    c.latitude, c.longitude, c.goal_amount::text,
    c.asset_code, c.status, c.escrow_status, c.escrow_contract_id,
    c.created_by, c.created_at, c.updated_at,
    exists (select 1 from resq.donation_targets t where t.id=c.id and t.organization_status='verified')
      as donation_escrow_authorized,
    coalesce((
      select sum(x.amount)::text from resq.campaign_contributions x
      where x.campaign_id = c.id and x.status = 'confirmed' and x.verified_ledger is not null and not x.demo
    ), '0') as raised_confirmed
  from resq.campaigns c
  join resq.organizations o on o.id = c.organization_id
`;

@Injectable()
export class CampaignsService {
  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
    @Inject(IdentityService) private readonly identity: IdentityService,
    @Inject(MaterialsService) private readonly materials: MaterialsService,
    @Inject(TrackingService) private readonly tracking: TrackingService,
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
      const subdivisionCode = input.subdivisionCode?.trim() || null;
      const subdivisionLabel =
        subdivisionCode == null
          ? null
          : input.subdivisionLabel?.trim() || null;
      await db.query(
        `insert into resq.campaigns(
          id, organization_id, name, emergency_description, fund_purpose,
          beneficiary_description, beneficiary_count, beneficiary_unit, location,
          country_code, subdivision_code, subdivision_label,
          helper_countries, helper_subdivisions,
          latitude, longitude, goal_amount, platform_fee_bps, created_by, updated_by
        ) values (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::text[],$14::jsonb,
          $15,$16,$17::numeric,$18::int,$19,$19
        )`,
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
          input.countryCode,
          subdivisionCode,
          subdivisionLabel,
          input.helperCountries ?? [],
          JSON.stringify(input.helperSubdivisions ?? []),
          input.latitude,
          input.longitude,
          goal,
          input.platformFeeBps ?? null,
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
    country?: LatamCountryCode;
    donorCountry?: LatamCountryCode;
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
      if (input.country) {
        params.push(input.country);
        filter += ` and c.country_code = $${params.length}`;
      }
      if (input.donorCountry) {
        params.push(input.donorCountry);
        // Empty helpers = open to any LatAm donor country.
        filter += ` and (
          coalesce(cardinality(c.helper_countries), 0) = 0
          or $${params.length} = any(c.helper_countries)
        )`;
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
      const needs = await this.materials.listNeedsForCampaign(db, id);
      return detail(row, needs);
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
      const details: CampaignDetail[] = [];
      for (const row of rows as CampaignRow[]) {
        const needs = await this.materials.listNeedsForCampaign(db, row.id);
        details.push(detail(row, needs));
      }
      return details;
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
    const needs = await this.materials.listNeedsForCampaign(db, id);
    return detail(row, needs);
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
         where campaign_id=$1 and status='confirmed' and verified_ledger is not null and not demo`,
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

      const nextCountry =
        input.countryCode !== undefined
          ? input.countryCode
          : campaign.country_code;
      let nextSubCode =
        input.subdivisionCode !== undefined
          ? input.subdivisionCode
          : campaign.subdivision_code;
      let nextSubLabel =
        input.subdivisionLabel !== undefined
          ? input.subdivisionLabel
          : campaign.subdivision_label;
      if (nextSubCode == null || String(nextSubCode).trim() === '') {
        nextSubCode = null;
        nextSubLabel = null;
      }
      const nextHelpers =
        input.helperCountries !== undefined
          ? input.helperCountries
          : (campaign.helper_countries ?? []);
      const nextHelperSubs =
        input.helperSubdivisions !== undefined
          ? input.helperSubdivisions
          : parseHelperSubdivisions(campaign.helper_subdivisions);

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
        country_code: nextCountry,
        subdivision_code: nextSubCode,
        subdivision_label: nextSubLabel,
        helper_countries: nextHelpers,
        helper_subdivisions: nextHelperSubs,
        latitude:
          input.latitude !== undefined ? input.latitude : campaign.latitude,
        longitude:
          input.longitude !== undefined ? input.longitude : campaign.longitude,
        goal_amount:
          input.goalAmount != null
            ? assertPositiveMoney(input.goalAmount)
            : String(campaign.goal_amount),
        platform_fee_bps:
          input.platformFeeBps !== undefined
            ? input.platformFeeBps
            : campaign.platform_fee_bps,
      };

      await db.query(
        `update resq.campaigns set
          name=$2, emergency_description=$3, fund_purpose=$4,
          beneficiary_description=$5, beneficiary_count=$6, beneficiary_unit=$7,
          location=$8, country_code=$9, subdivision_code=$10, subdivision_label=$11,
          helper_countries=$12::text[], helper_subdivisions=$13::jsonb,
          latitude=$14, longitude=$15, goal_amount=$16::numeric,
          platform_fee_bps=$17::int,
          updated_by=$18, updated_at=now()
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
          next.country_code,
          next.subdivision_code,
          next.subdivision_label,
          next.helper_countries,
          JSON.stringify(next.helper_subdivisions),
          next.latitude,
          next.longitude,
          next.goal_amount,
          next.platform_fee_bps,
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
      if (status === 'active' && from !== 'active') {
        await this.tracking.enqueueSandboxCampaignMail(db, {
          id: String(campaign.id),
          name: String(campaign.name),
          location: String(campaign.location ?? ''),
          countryCode: (campaign.country_code as string | null) ?? null,
          subdivisionCode: (campaign.subdivision_code as string | null) ?? null,
          demo: campaign.demo === true,
        });
      }
      return this.getOwned(db, id, user);
    });
  }

  async updateEscrow(
    user: string,
    id: string,
    escrowStatus: EscrowPrepStatus,
    escrowContractId?: string | null,
    authorizeDonationTarget = false,
  ) {
    return this.database.transaction(async (db) => {
      const locked = await db.query(
        `select * from resq.campaigns where id=$1 for update`,
        [id],
      );
      const campaign = locked.rows[0];
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      await this.requireCampaignManager(db, user, campaign.organization_id);
      const contractId = escrowContractId?.trim() || null;
      if (process.env.NODE_ENV === 'production' && escrowStatus === 'ready') {
        // Public Testnet sites may only link the escrow attested by our signed deployment flow.
        const verified = await db.query(`select 1 from resq.campaign_escrow_deployments
          where campaign_id=$1 and contract_id=$2 and tx_hash is not null and confirmed_at is not null`,
          [id, contractId ?? campaign.escrow_contract_id]);
        if (!verified.rows[0]) throw new BadRequestException('El escrow debe confirmarse en Stellar antes de vincularlo');
      }
      if (escrowStatus === 'ready' && !contractId && !campaign.escrow_contract_id) {
        throw new BadRequestException(
          'Para marcar el escrow como listo necesitás el contractId',
        );
      }
      if (
        contractId &&
        !/^C[A-Z2-7]{55}$/.test(contractId)
      ) {
        throw new BadRequestException(
          'El contractId debe ser una dirección de contrato Stellar C… válida',
        );
      }
      await db.query(
        `update resq.campaigns
         set escrow_status=$2,
             escrow_contract_id=coalesce($3, escrow_contract_id),
             updated_by=$4, updated_at=now()
         where id=$1`,
        [id, escrowStatus, contractId, user],
      );
      const effectiveContract =
        contractId ?? (campaign.escrow_contract_id as string | null);
      let authorized = false;
      if (
        authorizeDonationTarget &&
        escrowStatus === 'ready' &&
        effectiveContract
      ) {
        authorized = await this.upsertDonationEscrow(
          db,
          id,
          campaign.organization_id as string,
          effectiveContract,
        );
      }
      await db.query(
        `insert into resq.audit(actor, action, subject, reason, detail)
         values ($1,'campaign.escrow',$2,'Actualización de escrow',$3::jsonb)`,
        [
          user,
          id,
          JSON.stringify({
            escrowStatus,
            escrowContractId: contractId,
            authorizeDonationTarget,
            authorized,
          }),
        ],
      );
      return this.getOwned(db, id, user);
    });
  }

  /**
   * Idempotent link campaign escrow → donation_targets via org designation.
   * Does not create a second TW escrow; only attests the existing C-address.
   */
  private async upsertDonationEscrow(
    db: PoolClient,
    campaignId: string,
    organizationId: string,
    contractId: string,
  ): Promise<boolean> {
    const designation = await db.query(
      `select d.wallet_id
         from resq.designations d
         join resq.memberships m
           on m.organization_id = d.organization_id
          and m.user_id = d.user_id
          and m.active
          and m.role = 'operator'
         join resq.profiles p on p.id = d.user_id and p.active
         join resq.organizations o
           on o.id = d.organization_id and o.status = 'verified'
        where d.organization_id = $1 and d.active
        limit 1`,
      [organizationId],
    );
    const walletId = designation.rows[0]?.wallet_id as string | undefined;
    if (!walletId) {
      throw new BadRequestException(
        'Para autorizar donaciones la organización necesita una billetera designada (operador con billetera verificada).',
      );
    }
    await db.query(
      `insert into resq.donation_escrows(campaign_id, contract_id, receiver_wallet_id)
       values ($1, $2, $3)
       on conflict (campaign_id) do update
         set contract_id = excluded.contract_id,
             receiver_wallet_id = excluded.receiver_wallet_id`,
      [campaignId, contractId, walletId],
    );
    return true;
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
