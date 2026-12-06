import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  applyPartialReceive,
  availableForNewPledges,
  deriveNeedLifecycle,
  formatQuantity,
  materialCoverage,
  pendingToReceive,
  type CampaignNeedPublic,
  type MaterialPledgeDetail,
  type MaterialPledgeEvent,
  type MaterialPledgeStatus,
  type MaterialUnit,
  type OrganizationKind,
} from '@humanitarian-platform/shared';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { capabilities } from '../identity/policy.js';
import { loadNeedFlowSignals, refreshNeedLifecycle, type NeedFlowSignals } from './lifecycle.js';
import type { CreatePledgeBody, ReceivePledgeBody } from './validation.js';

type NeedRow = {
  id: string;
  campaign_id: string;
  kind: 'economic' | 'material';
  title: string;
  description: string;
  item_label: string | null;
  presentation: string | null;
  unit: MaterialUnit | null;
  quantity_requested: string | null;
  amount_requested: string | null;
  asset_code: 'USDC' | null;
  priority: number;
  instructions: string;
  status: 'active' | 'closed';
};

type PledgeAgg = {
  quantity_pledged: string;
  quantity_received_accepted: string;
  quantity_cancelled: string;
};

function pgCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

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
export class MaterialsService {
  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
    @Inject(IdentityService) private readonly identity: IdentityService,
  ) {}

  private async requireOrgManager(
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
      throw new ForbiddenException('Sin permiso de organización');
    }
    await this.identity.requireAccess(db, user, organizationId, 'manageCampaign', {
      responsibleOrg: organizationId,
    });
  }

  private async loadPledgeAggs(
    db: PoolClient,
    needId: string,
  ): Promise<PledgeAgg[]> {
    const legacy = async () => {
      const { rows } = await db.query(
        `select quantity_pledged::text, quantity_received_accepted::text,
                quantity_cancelled::text
         from resq.material_pledges where need_id=$1`,
        [needId],
      );
      return rows as PledgeAgg[];
    };
    // Contribution lines share availability with pledges. If the tracking
    // migration is not applied yet, campaign reads keep using pledges only.
    //
    // This is the SINGLE source of "committed / received" for a need, shared
    // by both the live chip (presentNeed → materialCoverage) and the
    // persisted cache (refreshNeedLifecycle → loadCommittedReceived). Keep
    // this query in sync with loadCommittedReceived in lifecycle.ts so the
    // two can never report different lifecycle stages.
    await db.query('SAVEPOINT material_contribution_lines');
    try {
      const { rows } = await db.query(
        `select quantity_pledged::text, quantity_received_accepted::text,
                quantity_cancelled::text
         from resq.material_pledges where need_id=$1
         union all
         select quantity::text, quantity_received::text, quantity_cancelled::text
         from resq.material_contribution_lines where need_id=$1`,
        [needId],
      );
      await db.query('RELEASE SAVEPOINT material_contribution_lines');
      return rows as PledgeAgg[];
    } catch (error) {
      await db.query('ROLLBACK TO SAVEPOINT material_contribution_lines');
      if (pgCode(error) === '42P01') return legacy();
      throw error;
    }
  }

  private async loadDistributed(
    db: PoolClient,
    needIds: string[],
  ): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    if (!needIds.length) return map;
    await db.query('SAVEPOINT material_distributed');
    try {
      const { rows } = await db.query(
        `select need_id, sum(quantity)::text as qty
         from resq.material_distributions
         where need_id = any($1::uuid[])
         group by need_id`,
        [needIds],
      );
      await db.query('RELEASE SAVEPOINT material_distributed');
      for (const row of rows as Array<{ need_id: string; qty: string }>) {
        map.set(row.need_id, row.qty);
      }
      return map;
    } catch (error) {
      await db.query('ROLLBACK TO SAVEPOINT material_distributed');
      if (pgCode(error) === '42P01') return map;
      throw error;
    }
  }

  presentNeed(
    row: NeedRow,
    pledges: PledgeAgg[],
    quantityDistributed = '0',
    signals: NeedFlowSignals = { hasPurchasePending: false, hasTransitPending: false },
  ): CampaignNeedPublic {
    const coverage =
      row.kind === 'material' && row.quantity_requested
        ? materialCoverage({
            quantityRequested: row.quantity_requested,
            quantityDistributed,
            pledges: pledges.map((p) => ({
              quantityPledged: p.quantity_pledged,
              quantityReceivedAccepted: p.quantity_received_accepted,
              quantityCancelled: p.quantity_cancelled,
            })),
          })
        : null;
    const lifecycle = coverage
      ? deriveNeedLifecycle({
          quantityRequested: coverage.requested,
          quantityCommitted: coverage.committed,
          quantityReceived: coverage.received,
          quantityDistributed: coverage.distributed,
          hasPurchasePending: signals.hasPurchasePending,
          hasTransitPending: signals.hasTransitPending,
        })
      : null;
    return {
      id: row.id,
      campaignId: row.campaign_id,
      kind: row.kind,
      title: row.title,
      description: row.description,
      itemLabel: row.item_label,
      presentation: row.presentation,
      unit: row.unit,
      quantityRequested: row.quantity_requested
        ? formatQuantity(Number(row.quantity_requested))
        : null,
      amountRequested: row.amount_requested,
      assetCode: row.asset_code,
      priority: row.priority,
      instructions: row.instructions,
      status: row.status,
      lifecycleStatus: lifecycle,
      coverage,
    };
  }

  async listNeedsForCampaign(
    db: PoolClient,
    campaignId: string,
  ): Promise<CampaignNeedPublic[]> {
    const { rows } = await db.query(
      `select id, campaign_id, kind, title, description, item_label, presentation,
              unit, quantity_requested::text, amount_requested::text, asset_code,
              priority, instructions, status
       from resq.campaign_needs
       where campaign_id=$1 and status='active'
       order by kind asc, priority asc, created_at asc, id asc`,
      [campaignId],
    );
    const materialIds = (rows as NeedRow[])
      .filter((row) => row.kind === 'material')
      .map((row) => row.id);
    const distributed = await this.loadDistributed(db, materialIds);
    const result: CampaignNeedPublic[] = [];
    for (const row of rows as NeedRow[]) {
      const pledges =
        row.kind === 'material' ? await this.loadPledgeAggs(db, row.id) : [];
      const signals =
        row.kind === 'material'
          ? await loadNeedFlowSignals(db, row.id)
          : { hasPurchasePending: false, hasTransitPending: false };
      result.push(
        this.presentNeed(row, pledges, distributed.get(row.id) ?? '0', signals),
      );
    }
    return result;
  }

  async listPublicNeeds(campaignId: string) {
    return this.database.transaction(async (db) => {
      const { rows } = await db.query(
        `select id from resq.campaigns
         where id=$1 and status in ('active','paused','closed')`,
        [campaignId],
      );
      if (!rows[0]) throw new NotFoundException('Campaña no disponible');
      return this.listNeedsForCampaign(db, campaignId);
    });
  }

  async createPledge(user: string, body: CreatePledgeBody) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);

      const existing = await db.query(
        `select p.id from resq.material_pledges p
         where p.donor_user_id=$1 and p.idempotency_key=$2`,
        [user, body.idempotencyKey],
      );
      if (existing.rows[0]) {
        return this.getPledgeDetail(db, existing.rows[0].id as string, user, false);
      }

      const needLock = await db.query(
        `select n.*, c.status as campaign_status, c.organization_id
         from resq.campaign_needs n
         join resq.campaigns c on c.id=n.campaign_id
         where n.id=$1 for update of n`,
        [body.needId],
      );
      const need = needLock.rows[0] as
        | (NeedRow & { campaign_status: string; organization_id: string })
        | undefined;
      if (!need || need.kind !== 'material' || need.status !== 'active') {
        throw new NotFoundException('Necesidad material no disponible');
      }
      if (need.campaign_status !== 'active') {
        throw new BadRequestException(
          'La campaña no admite nuevos aportes materiales',
        );
      }

      const pledges = await this.loadPledgeAggs(db, need.id);
      const available = availableForNewPledges({
        quantityRequested: String(need.quantity_requested),
        pledges: pledges.map((p) => ({
          quantityPledged: p.quantity_pledged,
          quantityReceivedAccepted: p.quantity_received_accepted,
          quantityCancelled: p.quantity_cancelled,
        })),
      });
      const qty = Number(body.quantity);
      if (qty > available + 0.00005) {
        throw new ConflictException(
          `Solo quedan ${formatQuantity(available)} ${need.unit ?? 'unidades'} disponibles para nuevos compromisos`,
        );
      }

      const insert = await db.query(
        `insert into resq.material_pledges(
          need_id, donor_user_id, quantity_pledged, status, delivery_mode,
          contact_name, contact_phone, contact_note, characteristics, idempotency_key
        ) values ($1,$2,$3::numeric,'pending_delivery','dropoff',$4,$5,$6,$7,$8)
        returning id`,
        [
          need.id,
          user,
          body.quantity,
          body.contactName ?? null,
          body.contactPhone ?? null,
          body.contactNote ?? null,
          body.characteristics ?? null,
          body.idempotencyKey,
        ],
      );
      const pledgeId = insert.rows[0].id as string;
      await db.query(
        `insert into resq.material_pledge_events(
          pledge_id, actor, from_status, to_status, quantity_delta, note
        ) values ($1,$2,null,'pending_delivery',$3::numeric,$4)`,
        [
          pledgeId,
          user,
          body.quantity,
          'Compromiso registrado. Reserva la cantidad hasta entrega o cancelación.',
        ],
      );
      await refreshNeedLifecycle(db, need.id);
      return this.getPledgeDetail(db, pledgeId, user, false);
    });
  }

  async cancelPending(user: string, pledgeId: string, note?: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const { rows } = await db.query(
        `select p.*, n.campaign_id
         from resq.material_pledges p
         join resq.campaign_needs n on n.id=p.need_id
         where p.id=$1 for update of p`,
        [pledgeId],
      );
      const pledge = rows[0];
      if (!pledge || pledge.donor_user_id !== user) {
        throw new NotFoundException('Compromiso no encontrado');
      }
      if (
        !['registered', 'pending_delivery', 'in_transit'].includes(
          pledge.status as string,
        )
      ) {
        throw new BadRequestException(
          'Solo se pueden cancelar compromisos pendientes de entrega',
        );
      }
      const pending = pendingToReceive({
        quantityPledged: String(pledge.quantity_pledged),
        quantityReceivedAccepted: String(pledge.quantity_received_accepted),
        quantityCancelled: String(pledge.quantity_cancelled),
      });
      const from = pledge.status as MaterialPledgeStatus;
      await db.query(
        `update resq.material_pledges
         set quantity_cancelled = quantity_pledged - quantity_received_accepted,
             status='cancelled', updated_at=now()
         where id=$1`,
        [pledgeId],
      );
      await db.query(
        `insert into resq.material_pledge_events(
          pledge_id, actor, from_status, to_status, quantity_delta, note
        ) values ($1,$2,$3,'cancelled',$4::numeric,$5)`,
        [
          pledgeId,
          user,
          from,
          formatQuantity(pending),
          note?.trim() || 'Compromiso cancelado por el donante',
        ],
      );
      await refreshNeedLifecycle(db, pledge.need_id as string);
      return this.getPledgeDetail(db, pledgeId, user, false);
    });
  }

  async markInTransit(user: string, pledgeId: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const { rows } = await db.query(
        `select * from resq.material_pledges where id=$1 for update`,
        [pledgeId],
      );
      const pledge = rows[0];
      if (!pledge || pledge.donor_user_id !== user) {
        throw new NotFoundException('Compromiso no encontrado');
      }
      if (pledge.status !== 'pending_delivery' && pledge.status !== 'registered') {
        throw new BadRequestException(
          'Solo un compromiso pendiente puede marcarse en tránsito',
        );
      }
      const from = pledge.status as MaterialPledgeStatus;
      await db.query(
        `update resq.material_pledges set status='in_transit', updated_at=now() where id=$1`,
        [pledgeId],
      );
      await db.query(
        `insert into resq.material_pledge_events(
          pledge_id, actor, from_status, to_status, note
        ) values ($1,$2,$3,'in_transit',$4)`,
        [pledgeId, user, from, 'Donante indica que el material está en camino al punto de entrega'],
      );
      await refreshNeedLifecycle(db, pledge.need_id as string);
      return this.getPledgeDetail(db, pledgeId, user, false);
    });
  }

  async receive(
    user: string,
    pledgeId: string,
    body: ReceivePledgeBody,
  ) {
    return this.database.transaction(async (db) => {
      const { rows } = await db.query(
        `select p.*, n.campaign_id, c.organization_id
         from resq.material_pledges p
         join resq.campaign_needs n on n.id=p.need_id
         join resq.campaigns c on c.id=n.campaign_id
         where p.id=$1 for update of p`,
        [pledgeId],
      );
      const pledge = rows[0];
      if (!pledge) throw new NotFoundException('Compromiso no encontrado');
      await this.requireOrgManager(db, user, pledge.organization_id as string);
      if (
        ['cancelled', 'received'].includes(pledge.status as string)
      ) {
        throw new BadRequestException('El compromiso ya está cerrado');
      }
      let result;
      try {
        result = applyPartialReceive({
          quantityPledged: String(pledge.quantity_pledged),
          quantityReceivedAccepted: String(pledge.quantity_received_accepted),
          quantityCancelled: String(pledge.quantity_cancelled),
          acceptQuantity: body.acceptQuantity,
          cancelRemainder: body.cancelRemainder,
        });
      } catch (error) {
        throw new BadRequestException(
          error instanceof Error ? error.message : 'Recepción inválida',
        );
      }
      const from = pledge.status as MaterialPledgeStatus;
      await db.query(
        `update resq.material_pledges
         set quantity_received_accepted=$2::numeric,
             quantity_cancelled=$3::numeric,
             status=$4,
             updated_at=now()
         where id=$1`,
        [
          pledgeId,
          result.quantityReceivedAccepted,
          result.quantityCancelled,
          result.status,
        ],
      );
      await db.query(
        `insert into resq.material_pledge_events(
          pledge_id, actor, from_status, to_status, quantity_delta, note
        ) values ($1,$2,$3,$4,$5::numeric,$6)`,
        [
          pledgeId,
          user,
          from,
          result.status,
          formatQuantity(result.acceptedDelta),
          body.note?.trim() ||
            (body.cancelRemainder
              ? 'Recepción parcial; remanente rechazado'
              : 'Recepción registrada por la organización'),
        ],
      );
      if (result.cancelledDelta > 0) {
        await db.query(
          `insert into resq.material_pledge_events(
            pledge_id, actor, from_status, to_status, quantity_delta, note
          ) values ($1,$2,$3,$3,$4::numeric,$5)`,
          [
            pledgeId,
            user,
            result.status,
            formatQuantity(result.cancelledDelta),
            'Remanente cancelado; vuelve a disponibilidad',
          ],
        );
      }
      await refreshNeedLifecycle(db, pledge.need_id as string);
      return this.getPledgeDetail(db, pledgeId, user, true);
    });
  }

  async rejectRemainder(user: string, pledgeId: string, note?: string) {
    return this.database.transaction(async (db) => {
      const { rows } = await db.query(
        `select p.*, c.organization_id
         from resq.material_pledges p
         join resq.campaign_needs n on n.id=p.need_id
         join resq.campaigns c on c.id=n.campaign_id
         where p.id=$1 for update of p`,
        [pledgeId],
      );
      const pledge = rows[0];
      if (!pledge) throw new NotFoundException('Compromiso no encontrado');
      await this.requireOrgManager(db, user, pledge.organization_id as string);
      const pending = pendingToReceive({
        quantityPledged: String(pledge.quantity_pledged),
        quantityReceivedAccepted: String(pledge.quantity_received_accepted),
        quantityCancelled: String(pledge.quantity_cancelled),
      });
      if (pending <= 0) {
        throw new BadRequestException('No hay remanente pendiente');
      }
      const accepted = Number(pledge.quantity_received_accepted);
      const from = pledge.status as MaterialPledgeStatus;
      const toStatus: MaterialPledgeStatus =
        accepted > 0 ? 'received' : 'cancelled';
      await db.query(
        `update resq.material_pledges
         set quantity_cancelled = quantity_pledged - quantity_received_accepted,
             status=$2, updated_at=now()
         where id=$1`,
        [pledgeId, toStatus],
      );
      await db.query(
        `insert into resq.material_pledge_events(
          pledge_id, actor, from_status, to_status, quantity_delta, note
        ) values ($1,$2,$3,$4,$5::numeric,$6)`,
        [
          pledgeId,
          user,
          from,
          toStatus,
          formatQuantity(pending),
          note?.trim() || 'Organización rechaza el remanente pendiente',
        ],
      );
      await refreshNeedLifecycle(db, pledge.need_id as string);
      return this.getPledgeDetail(db, pledgeId, user, true);
    });
  }

  async listMine(user: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const { rows } = await db.query(
        `select p.id, p.need_id, n.campaign_id, c.name as campaign_name,
                o.name as organization_name, n.item_label, n.unit,
                p.quantity_pledged::text, p.quantity_received_accepted::text,
                p.quantity_cancelled::text, p.status, p.delivery_mode,
                p.characteristics, p.created_at, p.updated_at
         from resq.material_pledges p
         join resq.campaign_needs n on n.id=p.need_id
         join resq.campaigns c on c.id=n.campaign_id
         join resq.organizations o on o.id=c.organization_id
         where p.donor_user_id=$1
         order by p.created_at desc, p.id desc`,
        [user],
      );
      return {
        items: rows.map((row) => this.summarizePledge(row)),
      };
    });
  }

  async listForCampaignOrg(user: string, campaignId: string) {
    return this.database.transaction(async (db) => {
      const { rows: campaigns } = await db.query(
        `select organization_id from resq.campaigns where id=$1`,
        [campaignId],
      );
      if (!campaigns[0]) throw new NotFoundException('Campaña no encontrada');
      await this.requireOrgManager(
        db,
        user,
        campaigns[0].organization_id as string,
      );
      const { rows } = await db.query(
        `select p.id, p.need_id, n.campaign_id, c.name as campaign_name,
                o.name as organization_name, n.item_label, n.unit,
                p.quantity_pledged::text, p.quantity_received_accepted::text,
                p.quantity_cancelled::text, p.status, p.delivery_mode,
                p.characteristics, p.created_at, p.updated_at,
                p.contact_name, p.contact_phone, p.contact_note
         from resq.material_pledges p
         join resq.campaign_needs n on n.id=p.need_id
         join resq.campaigns c on c.id=n.campaign_id
         join resq.organizations o on o.id=c.organization_id
         where n.campaign_id=$1
         order by p.created_at desc, p.id desc`,
        [campaignId],
      );
      return {
        items: rows.map((row) => ({
          ...this.summarizePledge(row),
          contactName: row.contact_name as string | null,
          contactPhone: row.contact_phone as string | null,
          contactNote: row.contact_note as string | null,
        })),
      };
    });
  }

  async getMineDetail(user: string, pledgeId: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      return this.getPledgeDetail(db, pledgeId, user, false);
    });
  }

  private summarizePledge(row: Record<string, unknown>) {
    const pending = pendingToReceive({
      quantityPledged: String(row.quantity_pledged),
      quantityReceivedAccepted: String(row.quantity_received_accepted),
      quantityCancelled: String(row.quantity_cancelled),
    });
    return {
      id: row.id as string,
      needId: row.need_id as string,
      campaignId: row.campaign_id as string,
      campaignName: row.campaign_name as string,
      organizationName: row.organization_name as string,
      itemLabel: row.item_label as string,
      unit: row.unit as MaterialUnit,
      quantityPledged: formatQuantity(Number(row.quantity_pledged)),
      quantityReceivedAccepted: formatQuantity(
        Number(row.quantity_received_accepted),
      ),
      quantityCancelled: formatQuantity(Number(row.quantity_cancelled)),
      pendingToReceive: formatQuantity(pending),
      status: row.status as MaterialPledgeStatus,
      deliveryMode: 'dropoff' as const,
      characteristics: (row.characteristics as string | null) ?? null,
      createdAt: new Date(row.created_at as string).toISOString(),
      updatedAt: new Date(row.updated_at as string).toISOString(),
    };
  }

  private async getPledgeDetail(
    db: PoolClient,
    pledgeId: string,
    user: string,
    asOrg: boolean,
  ): Promise<MaterialPledgeDetail> {
    const { rows } = await db.query(
      `select p.id, p.need_id, n.campaign_id, c.name as campaign_name,
              o.name as organization_name, n.item_label, n.unit, n.instructions,
              p.quantity_pledged::text, p.quantity_received_accepted::text,
              p.quantity_cancelled::text, p.status, p.delivery_mode,
              p.characteristics, p.created_at, p.updated_at,
              p.donor_user_id, p.contact_name, p.contact_phone, p.contact_note,
              c.organization_id
       from resq.material_pledges p
       join resq.campaign_needs n on n.id=p.need_id
       join resq.campaigns c on c.id=n.campaign_id
       join resq.organizations o on o.id=c.organization_id
       where p.id=$1`,
      [pledgeId],
    );
    const row = rows[0];
    if (!row) throw new NotFoundException('Compromiso no encontrado');
    const isDonor = row.donor_user_id === user;
    if (!isDonor && !asOrg) {
      throw new NotFoundException('Compromiso no encontrado');
    }
    const events = await db.query(
      `select id, pledge_id, actor, from_status, to_status,
              quantity_delta::text, note, occurred_at
       from resq.material_pledge_events
       where pledge_id=$1
       order by occurred_at asc, id asc`,
      [pledgeId],
    );
    const summary = this.summarizePledge(row);
    const eventRows: MaterialPledgeEvent[] = events.rows.map((e) => ({
      id: Number(e.id),
      pledgeId: e.pledge_id as string,
      actor: (e.actor as string | null) ?? null,
      fromStatus: (e.from_status as MaterialPledgeStatus | null) ?? null,
      toStatus: e.to_status as MaterialPledgeStatus,
      quantityDelta: e.quantity_delta
        ? formatQuantity(Number(e.quantity_delta))
        : null,
      note: e.note as string,
      occurredAt: new Date(e.occurred_at as string).toISOString(),
    }));
    return {
      ...summary,
      instructions: row.instructions as string,
      contactName:
        isDonor || asOrg ? (row.contact_name as string | null) : undefined,
      contactPhone:
        isDonor || asOrg ? (row.contact_phone as string | null) : undefined,
      contactNote:
        isDonor || asOrg ? (row.contact_note as string | null) : undefined,
      events: eventRows,
    };
  }
}
