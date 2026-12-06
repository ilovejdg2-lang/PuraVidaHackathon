import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import {
  applyPackageAccept,
  assertContributionLines,
  assertDistributable,
  assertPackagingPlan,
  availableForNewPledges,
  formatQuantity,
  isPublicCode,
  normalizePublicCode,
  parseQuantity,
  publicCodeFromBytes,
  type ContributionDeliveryMode,
  type MaterialContributionStatus,
  type MaterialCodeLookup,
  type MaterialChatThread,
  type MaterialContributionDetail,
  type MaterialContributionLineView,
  type MaterialContributionSummary,
  type MaterialDistributionResult,
  type MaterialFlowEvent,
  type MaterialPackageView,
  type MaterialPointPublic,
  type MaterialUnit,
  type OrganizationKind,
  type PackageStatus,
  type PointKind,
  type PublicCodePrefix,
} from '@humanitarian-platform/shared';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { capabilities } from '../identity/policy.js';
import { refreshNeedLifecycle } from './lifecycle.js';
import type {
  CreateContributionBody,
  CreateDistributionBody,
  CreatePackagesBody,
  CreatePointBody,
  ReceivePackageBody,
} from './validation.js';

type CampaignMail = {
  id: string;
  name: string;
  location: string;
  countryCode: string | null;
  subdivisionCode: string | null;
  demo: boolean;
};

function pgCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function pgConstraint(error: unknown): string {
  if (typeof error === 'object' && error && 'constraint' in error) {
    const name = (error as { constraint: unknown }).constraint;
    return typeof name === 'string' ? name : '';
  }
  return '';
}

function badRequest(error: unknown): never {
  if (error instanceof BadRequestException) throw error;
  if (error instanceof Error) throw new BadRequestException(error.message);
  throw new BadRequestException('Solicitud inválida');
}

function iso(value: string | Date): string {
  return new Date(value).toISOString();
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

async function insertPublicCode(
  db: PoolClient,
  prefix: PublicCodePrefix,
  insert: (code: string) => Promise<string>,
): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const publicCode = publicCodeFromBytes(prefix, randomBytes(8));
    const save = `public_code_${attempt}`;
    await db.query(`SAVEPOINT ${save}`);
    try {
      const id = await insert(publicCode);
      await db.query(`RELEASE SAVEPOINT ${save}`);
      return id;
    } catch (error) {
      await db.query(`ROLLBACK TO SAVEPOINT ${save}`);
      if (
        pgCode(error) === '23505' &&
        pgConstraint(error).includes('public_code') &&
        attempt < 4
      ) {
        continue;
      }
      throw error;
    }
  }
  throw new ConflictException('No se pudo asignar un código público');
}

@Injectable()
export class TrackingService {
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
    await this.identity.requireAccess(
      db,
      user,
      organizationId,
      'manageCampaign',
      { responsibleOrg: organizationId },
    );
  }

  private async refreshContributionNeeds(
    db: PoolClient,
    contributionId: string,
  ) {
    const { rows } = await db.query(
      `select distinct need_id
       from resq.material_contribution_lines
       where contribution_id=$1`,
      [contributionId],
    );
    for (const row of rows as Array<{ need_id: string }>) {
      await refreshNeedLifecycle(db, row.need_id);
    }
  }

  async enqueueSandboxCampaignMail(
    db: PoolClient,
    campaign: CampaignMail,
  ): Promise<number> {
    await db.query('SAVEPOINT sandbox_mail');
    try {
      const subject = `Campaña publicada: ${campaign.name}`.slice(0, 200);
      const body = [
        campaign.demo
          ? 'Dato ilustrativo (demo).'
          : 'Aviso de campaña publicada.',
        campaign.name,
        campaign.location,
        `País: ${campaign.countryCode ?? '—'} · Zona: ${campaign.subdivisionCode ?? '—'}`,
        'Este mensaje quedó en la bandeja sandbox. No se envió a un proveedor de correo.',
        'No hay seguimiento GPS del envío.',
      ]
        .join('\n')
        .slice(0, 4000);
      const result = await db.query(
        `insert into resq.mail_outbox
           (kind, campaign_id, recipient_user_id, recipient_email, subject, body, status)
         select 'campaign_published', $1, p.id, trim(p.notify_email), $2, $3, 'sandbox'
         from resq.profiles p
         where p.active
           and p.notify_enabled
           and p.notify_email is not null
           and (
             ($4::text is not null and upper($4) = any(p.notify_countries))
             or ($5::text is not null and $5 = any(p.notify_subdivisions))
           )
         on conflict (kind, campaign_id, recipient_user_id) do nothing`,
        [
          campaign.id,
          subject,
          body,
          campaign.countryCode,
          campaign.subdivisionCode,
        ],
      );
      await db.query('RELEASE SAVEPOINT sandbox_mail');
      return result.rowCount ?? 0;
    } catch (error) {
      await db.query('ROLLBACK TO SAVEPOINT sandbox_mail');
      const code = pgCode(error);
      if (code === '42P01' || code === '42703') return 0;
      throw error;
    }
  }

  async listPoints(campaignId: string): Promise<MaterialPointPublic[]> {
    return this.database.transaction(async (db) => {
      const campaign = await db.query(
        `select id from resq.campaigns
         where id=$1 and status in ('active','paused','closed')`,
        [campaignId],
      );
      if (!campaign.rows[0]) throw new NotFoundException('Campaña no disponible');
      await db.query('SAVEPOINT material_points');
      try {
        const { rows } = await db.query(
          `select id, campaign_id, kind, name, address, instructions, demo
           from resq.material_points
           where campaign_id=$1 and active
           order by kind asc, name asc, id asc`,
          [campaignId],
        );
        await db.query('RELEASE SAVEPOINT material_points');
        return rows.map((row) => this.presentPoint(row));
      } catch (error) {
        await db.query('ROLLBACK TO SAVEPOINT material_points');
        if (pgCode(error) === '42P01') return [];
        throw error;
      }
    });
  }

  async createPoint(user: string, campaignId: string, body: CreatePointBody) {
    return this.database.transaction(async (db) => {
      const locked = await db.query(
        `select organization_id, demo from resq.campaigns where id=$1 for update`,
        [campaignId],
      );
      const campaign = locked.rows[0];
      if (!campaign) throw new NotFoundException('Campaña no encontrada');
      await this.requireOrgManager(db, user, campaign.organization_id as string);
      const { rows } = await db.query(
        `insert into resq.material_points
           (campaign_id, kind, name, address, instructions, demo)
         values ($1,$2,$3,$4,$5,$6)
         returning id, campaign_id, kind, name, address, instructions, demo`,
        [
          campaignId,
          body.kind,
          body.name.trim(),
          body.address.trim(),
          body.instructions?.trim() ?? '',
          campaign.demo === true,
        ],
      );
      return this.presentPoint(rows[0]);
    });
  }

  async createContribution(user: string, body: CreateContributionBody) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const existing = await db.query(
        `select id from resq.material_contributions
         where donor_user_id=$1 and idempotency_key=$2`,
        [user, body.idempotencyKey],
      );
      if (existing.rows[0]) {
        return this.detail(db, existing.rows[0].id as string, true);
      }

      const campaignLock = await db.query(
        `select id, organization_id, status, name, demo
         from resq.campaigns where id=$1 for update`,
        [body.campaignId],
      );
      const campaign = campaignLock.rows[0];
      if (!campaign) throw new NotFoundException('Campaña no disponible');
      if (campaign.status !== 'active') {
        throw new BadRequestException(
          'La campaña no admite nuevos aportes materiales',
        );
      }

      let deliveryMode: ContributionDeliveryMode = 'dropoff';
      let pointId: string | null = null;
      const points = await db.query(
        `select id, kind from resq.material_points
         where campaign_id=$1 and active`,
        [body.campaignId],
      );
      if (points.rows.length > 0 && !body.pointId) {
        throw new BadRequestException('Elegí un punto de entrega o de compra');
      }
      if (body.pointId) {
        const point = points.rows.find((row) => row.id === body.pointId);
        if (!point) throw new NotFoundException('Punto no disponible');
        pointId = body.pointId;
        deliveryMode = point.kind === 'purchase' ? 'purchase' : 'dropoff';
      }

      const needIds = body.lines.map((line) => line.needId).sort();
      const availability: Array<{ needId: string; remaining: string }> = [];
      for (const needId of needIds) {
        const need = await db.query(
          `select id, campaign_id, kind, status, quantity_requested::text
           from resq.campaign_needs where id=$1 for update`,
          [needId],
        );
        const row = need.rows[0];
        if (
          !row ||
          row.campaign_id !== body.campaignId ||
          row.kind !== 'material' ||
          row.status !== 'active'
        ) {
          throw new NotFoundException('Necesidad material no disponible');
        }
        const pledges = await db.query(
          `select quantity_pledged::text as pledged, quantity_cancelled::text as cancelled
           from resq.material_pledges where need_id=$1
           union all
           select quantity::text, quantity_cancelled::text
           from resq.material_contribution_lines where need_id=$1`,
          [needId],
        );
        const remaining = availableForNewPledges({
          quantityRequested: row.quantity_requested as string,
          pledges: pledges.rows.map((item) => ({
            quantityPledged: item.pledged as string,
            quantityReceivedAccepted: '0',
            quantityCancelled: item.cancelled as string,
          })),
        });
        availability.push({
          needId,
          remaining: formatQuantity(remaining),
        });
      }

      let lines: Array<{ needId: string; quantity: string }>;
      try {
        lines = assertContributionLines({ lines: body.lines, availability });
      } catch (error) {
        badRequest(error);
      }

      const contributionId = await insertPublicCode(db, 'PV', async (code) => {
        const inserted = await db.query(
          `insert into resq.material_contributions(
             campaign_id, donor_user_id, point_id, public_code, status,
             delivery_mode, contact_name, contact_phone, contact_note,
             idempotency_key, demo
           ) values ($1,$2,$3,$4,'registered',$5,$6,$7,$8,$9,$10)
           returning id`,
          [
            body.campaignId,
            user,
            pointId,
            code,
            deliveryMode,
            body.contactName?.trim() ?? null,
            body.contactPhone?.trim() ?? null,
            body.contactNote?.trim() ?? null,
            body.idempotencyKey,
            campaign.demo === true,
          ],
        );
        return inserted.rows[0].id as string;
      });

      for (const line of lines) {
        const source = body.lines.find((item) => item.needId === line.needId);
        await db.query(
          `insert into resq.material_contribution_lines(
             contribution_id, need_id, quantity, characteristics
           ) values ($1,$2,$3::numeric,$4)`,
          [
            contributionId,
            line.needId,
            line.quantity,
            source?.characteristics?.trim() ?? null,
          ],
        );
      }

      await db.query(
        `insert into resq.chat_threads(
           contribution_id, campaign_id, donor_user_id, organization_id
         ) values ($1,$2,$3,$4)`,
        [contributionId, body.campaignId, user, campaign.organization_id],
      );
      await this.event(db, contributionId, user, {
        kind: 'created',
        toStatus: 'registered',
        note: 'Aporte registrado',
      });
      await this.refreshContributionNeeds(db, contributionId);
      return this.detail(db, contributionId, true);
    });
  }

  async listMine(user: string): Promise<{ items: MaterialContributionSummary[] }> {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const { rows } = await db.query(
        `select c.id, c.public_code, c.campaign_id, camp.name as campaign_name,
                o.name as organization_name, c.status, c.delivery_mode, c.demo,
                c.created_at,
                (select count(*)::int from resq.material_contribution_lines l
                 where l.contribution_id=c.id) as item_count
         from resq.material_contributions c
         join resq.campaigns camp on camp.id=c.campaign_id
         join resq.organizations o on o.id=camp.organization_id
         where c.donor_user_id=$1
         order by c.created_at desc, c.id desc`,
        [user],
      );
      return { items: rows.map((row) => this.presentSummary(row)) };
    });
  }

  async getMine(user: string, id: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const { rows } = await db.query(
        `select id from resq.material_contributions
         where id=$1 and donor_user_id=$2`,
        [id, user],
      );
      if (!rows[0]) throw new NotFoundException('Aporte no encontrado');
      return this.detail(db, id, true);
    });
  }

  async createPackages(user: string, id: string, body: CreatePackagesBody) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const locked = await db.query(
        `select id, status, donor_user_id from resq.material_contributions
         where id=$1 for update`,
        [id],
      );
      const contribution = locked.rows[0];
      if (!contribution || contribution.donor_user_id !== user) {
        throw new NotFoundException('Aporte no encontrado');
      }
      if (['cancelled', 'received', 'distributed'].includes(contribution.status)) {
        throw new BadRequestException('Este aporte ya no admite paquetes');
      }
      const lineRows = await db.query(
        `select id, quantity::text,
                coalesce((
                  select sum(pc.quantity)::text
                  from resq.material_package_contents pc
                  join resq.material_packages p on p.id=pc.package_id
                  join resq.material_shipments s on s.id=p.shipment_id
                  where s.contribution_id=$1 and pc.line_id=l.id
                ), '0') as packaged
         from resq.material_contribution_lines l
         where l.contribution_id=$1
         for update`,
        [id],
      );
      try {
        assertPackagingPlan({
          lines: lineRows.rows.map((row) => ({
            id: row.id as string,
            quantity: row.quantity as string,
            alreadyPackaged: row.packaged as string,
          })),
          packages: body.packages,
        });
      } catch (error) {
        badRequest(error);
      }

      const shipment = await db.query(
        `insert into resq.material_shipments(contribution_id, status)
         values ($1,'sealed') returning id`,
        [id],
      );
      const shipmentId = shipment.rows[0].id as string;
      for (const pkg of body.packages) {
        const packageId = await insertPublicCode(db, 'PK', async (code) => {
          const inserted = await db.query(
            `insert into resq.material_packages(shipment_id, public_code, status)
             values ($1,$2,'labeled') returning id`,
            [shipmentId, code],
          );
          return inserted.rows[0].id as string;
        });
        for (const content of pkg.contents) {
          await db.query(
            `insert into resq.material_package_contents(package_id, line_id, quantity)
             values ($1,$2,$3::numeric)`,
            [packageId, content.lineId, content.quantity],
          );
        }
      }
      if (contribution.status === 'registered') {
        await db.query(
          `update resq.material_contributions
           set status='packaged', updated_at=now() where id=$1`,
          [id],
        );
      }
      await this.event(db, id, user, {
        kind: 'packaged',
        fromStatus: contribution.status as string,
        toStatus:
          contribution.status === 'registered'
            ? 'packaged'
            : (contribution.status as string),
        note: 'Paquetes etiquetados',
      });
      return this.detail(db, id, true);
    });
  }

  async markInTransit(user: string, id: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const locked = await db.query(
        `select id, status, donor_user_id from resq.material_contributions
         where id=$1 for update`,
        [id],
      );
      const contribution = locked.rows[0];
      if (!contribution || contribution.donor_user_id !== user) {
        throw new NotFoundException('Aporte no encontrado');
      }
      if (['cancelled', 'received', 'distributed'].includes(contribution.status)) {
        throw new BadRequestException('El aporte no puede marcarse en tránsito');
      }
      const packages = await db.query(
        `select p.id from resq.material_packages p
         join resq.material_shipments s on s.id=p.shipment_id
         where s.contribution_id=$1`,
        [id],
      );
      if (!packages.rows.length) {
        throw new BadRequestException('Primero etiquetá al menos un paquete');
      }
      await db.query(
        `update resq.material_packages p
         set status='in_transit'
         from resq.material_shipments s
         where s.id=p.shipment_id and s.contribution_id=$1
           and p.status='labeled'`,
        [id],
      );
      await db.query(
        `update resq.material_shipments set status='in_transit'
         where contribution_id=$1 and status in ('open','sealed')`,
        [id],
      );
      const next =
        contribution.status === 'partially_received'
          ? 'partially_received'
          : 'in_transit';
      await db.query(
        `update resq.material_contributions
         set status=$2, updated_at=now() where id=$1`,
        [id, next],
      );
      await this.event(db, id, user, {
        kind: 'in_transit',
        fromStatus: contribution.status as string,
        toStatus: next,
        note: 'El donante marcó los paquetes en tránsito. No es una ubicación GPS.',
      });
      await this.refreshContributionNeeds(db, id);
      return this.detail(db, id, true);
    });
  }

  async cancelUnpacked(user: string, id: string, note?: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const locked = await db.query(
        `select id, status, donor_user_id from resq.material_contributions
         where id=$1 for update`,
        [id],
      );
      const contribution = locked.rows[0];
      if (!contribution || contribution.donor_user_id !== user) {
        throw new NotFoundException('Aporte no encontrado');
      }
      const packages = await db.query(
        `select 1 from resq.material_packages p
         join resq.material_shipments s on s.id=p.shipment_id
         where s.contribution_id=$1 limit 1`,
        [id],
      );
      if (packages.rows.length) {
        throw new BadRequestException(
          'No se puede cancelar un aporte que ya tiene etiquetas',
        );
      }
      const lines = await db.query(
        `select id, quantity::text, quantity_received::text
         from resq.material_contribution_lines
         where contribution_id=$1 for update`,
        [id],
      );
      if (
        lines.rows.some((row) => parseQuantity(row.quantity_received as string) > 0)
      ) {
        throw new BadRequestException('Ya hay unidades recibidas');
      }
      await db.query(
        `update resq.material_contribution_lines
         set quantity_cancelled=quantity where contribution_id=$1`,
        [id],
      );
      await db.query(
        `update resq.material_contributions
         set status='cancelled', updated_at=now() where id=$1`,
        [id],
      );
      await this.event(db, id, user, {
        kind: 'cancelled',
        fromStatus: contribution.status as string,
        toStatus: 'cancelled',
        note: note?.trim() || 'Aporte cancelado antes de etiquetar',
      });
      await this.refreshContributionNeeds(db, id);
      return this.detail(db, id, true);
    });
  }

  async lookupCode(raw: string): Promise<MaterialCodeLookup> {
    const code = normalizePublicCode(raw);
    if (!isPublicCode(code)) {
      throw new BadRequestException('Código público inválido');
    }
    return this.database.transaction(async (db) => {
      if (code.startsWith('PK-')) {
        const { rows } = await db.query(
          `select p.public_code, p.status, c.campaign_id, camp.name as campaign_name,
                  c.demo
           from resq.material_packages p
           join resq.material_shipments s on s.id=p.shipment_id
           join resq.material_contributions c on c.id=s.contribution_id
           join resq.campaigns camp on camp.id=c.campaign_id
           where p.public_code=$1`,
          [code],
        );
        const pkg = rows[0];
        if (!pkg) throw new NotFoundException('Código no encontrado');
        const contents = await db.query(
          `select n.item_label, n.unit, pc.quantity::text, pc.quantity_accepted::text
           from resq.material_package_contents pc
           join resq.material_packages p on p.id=pc.package_id
           join resq.material_contribution_lines l on l.id=pc.line_id
           join resq.campaign_needs n on n.id=l.need_id
           where p.public_code=$1
           order by n.priority, n.id`,
          [code],
        );
        return {
          kind: 'package',
          publicCode: pkg.public_code as string,
          campaignId: pkg.campaign_id as string,
          campaignName: pkg.campaign_name as string,
          status: pkg.status as string,
          demo: pkg.demo === true,
          lines: contents.rows.map((row) => ({
            itemLabel: row.item_label as string,
            unit: row.unit as MaterialUnit,
            quantity: formatQuantity(Number(row.quantity)),
            quantityAccepted: formatQuantity(Number(row.quantity_accepted)),
          })),
        };
      }
      const { rows } = await db.query(
        `select c.public_code, c.status, c.campaign_id, camp.name as campaign_name, c.demo
         from resq.material_contributions c
         join resq.campaigns camp on camp.id=c.campaign_id
         where c.public_code=$1`,
        [code],
      );
      const contribution = rows[0];
      if (!contribution) throw new NotFoundException('Código no encontrado');
      const lines = await db.query(
        `select n.item_label, n.unit, l.quantity::text, l.quantity_received::text
         from resq.material_contribution_lines l
         join resq.material_contributions c on c.id=l.contribution_id
         join resq.campaign_needs n on n.id=l.need_id
         where c.public_code=$1
         order by n.priority, n.id`,
        [code],
      );
      return {
        kind: 'contribution',
        publicCode: contribution.public_code as string,
        campaignId: contribution.campaign_id as string,
        campaignName: contribution.campaign_name as string,
        status: contribution.status as string,
        demo: contribution.demo === true,
        lines: lines.rows.map((row) => ({
          itemLabel: row.item_label as string,
          unit: row.unit as MaterialUnit,
          quantity: formatQuantity(Number(row.quantity)),
          quantityAccepted: formatQuantity(Number(row.quantity_received)),
        })),
      };
    });
  }

  async receivePackage(user: string, body: ReceivePackageBody) {
    const code = normalizePublicCode(body.publicCode);
    if (!isPublicCode(code) || !code.startsWith('PK-')) {
      throw new BadRequestException('El código del paquete no es válido');
    }
    return this.database.transaction(async (db) => {
      const locked = await db.query(
        `select p.id, p.status, c.id as contribution_id, c.status as contribution_status,
                camp.organization_id
         from resq.material_packages p
         join resq.material_shipments s on s.id=p.shipment_id
         join resq.material_contributions c on c.id=s.contribution_id
         join resq.campaigns camp on camp.id=c.campaign_id
         where p.public_code=$1
         for update of p`,
        [code],
      );
      const pkg = locked.rows[0];
      if (!pkg) throw new NotFoundException('Paquete no encontrado');
      await this.requireOrgManager(db, user, pkg.organization_id as string);
      if (pkg.status === 'distributed') {
        throw new BadRequestException('El paquete ya fue distribuido');
      }
      const contents = await db.query(
        `select id, line_id, quantity::text, quantity_accepted::text
         from resq.material_package_contents
         where package_id=$1
         for update`,
        [pkg.id],
      );
      await db.query(
        `select id from resq.material_contribution_lines
         where contribution_id=$1 for update`,
        [pkg.contribution_id],
      );
      const accepts = new Map<string, string>();
      if (!body.lines?.length) {
        for (const row of contents.rows) {
          const pending =
            parseQuantity(row.quantity as string) -
            parseQuantity(row.quantity_accepted as string);
          if (pending > 0.00005) {
            accepts.set(row.id as string, formatQuantity(pending));
          }
        }
      } else {
        const known = new Set(contents.rows.map((row) => row.id as string));
        for (const line of body.lines) {
          if (!known.has(line.contentId)) {
            throw new BadRequestException('El contenido no pertenece al paquete');
          }
          accepts.set(line.contentId, line.acceptQuantity);
        }
      }
      if (accepts.size === 0) {
        throw new BadRequestException('No queda cantidad pendiente en el paquete');
      }
      for (const row of contents.rows) {
        const acceptQuantity = accepts.get(row.id as string);
        if (!acceptQuantity) continue;
        let applied: ReturnType<typeof applyPackageAccept>;
        try {
          applied = applyPackageAccept({
            quantity: row.quantity as string,
            quantityAccepted: row.quantity_accepted as string,
            acceptQuantity,
          });
        } catch (error) {
          badRequest(error);
        }
        await db.query(
          `update resq.material_package_contents
           set quantity_accepted=$2::numeric where id=$1`,
          [row.id, applied.quantityAccepted],
        );
        await db.query(
          `update resq.material_contribution_lines
           set quantity_received = quantity_received + $2::numeric
           where id=$1`,
          [row.line_id, formatQuantity(applied.acceptedDelta)],
        );
      }
      const after = await db.query(
        `select quantity::text, quantity_accepted::text
         from resq.material_package_contents where package_id=$1`,
        [pkg.id],
      );
      const allAccepted = after.rows.every(
        (row) =>
          parseQuantity(row.quantity_accepted as string) + 0.00005 >=
          parseQuantity(row.quantity as string),
      );
      const packageStatus: PackageStatus = allAccepted
        ? 'received'
        : 'partially_received';
      await db.query(`update resq.material_packages set status=$2 where id=$1`, [
        pkg.id,
        packageStatus,
      ]);
      const next = await this.rollupContribution(
        db,
        pkg.contribution_id as string,
        pkg.contribution_status as string,
      );
      await this.event(db, pkg.contribution_id as string, user, {
        kind: 'received',
        packageId: pkg.id as string,
        fromStatus: pkg.contribution_status as string,
        toStatus: next,
        note: body.note?.trim() || `Paquete ${code} recibido`,
      });
      await this.refreshContributionNeeds(db, pkg.contribution_id as string);
      return this.detail(db, pkg.contribution_id as string, true);
    });
  }

  async distribute(
    user: string,
    campaignId: string,
    body: CreateDistributionBody,
  ): Promise<MaterialDistributionResult> {
    return this.database.transaction(async (db) => {
      const campaign = await db.query(
        `select id, organization_id, demo from resq.campaigns where id=$1 for update`,
        [campaignId],
      );
      if (!campaign.rows[0]) throw new NotFoundException('Campaña no encontrada');
      await this.requireOrgManager(
        db,
        user,
        campaign.rows[0].organization_id as string,
      );
      const need = await db.query(
        `select id, kind, status from resq.campaign_needs
         where id=$1 and campaign_id=$2 for update`,
        [body.needId, campaignId],
      );
      if (!need.rows[0] || need.rows[0].kind !== 'material') {
        throw new NotFoundException('Necesidad material no disponible');
      }
      const totals = await db.query(
        `select
           coalesce((
             select sum(quantity_received_accepted) from resq.material_pledges
             where need_id=$1
           ), 0)::text as pledge_received,
           coalesce((
             select sum(quantity_received) from resq.material_contribution_lines
             where need_id=$1
           ), 0)::text as line_received,
           coalesce((
             select sum(quantity) from resq.material_distributions where need_id=$1
           ), 0)::text as distributed`,
        [body.needId],
      );
      const received =
        parseQuantity(totals.rows[0].pledge_received as string) +
        parseQuantity(totals.rows[0].line_received as string);
      let quantity: string;
      try {
        quantity = assertDistributable({
          quantityReceived: formatQuantity(received),
          quantityDistributed: totals.rows[0].distributed as string,
          quantity: body.quantity,
        });
      } catch (error) {
        badRequest(error);
      }
      if (body.contributionId) {
        const line = await db.query(
          `select l.quantity_received::text as received,
                  coalesce((
                    select sum(d.quantity)::text from resq.material_distributions d
                    where d.contribution_id=$1 and d.need_id=$2
                  ), '0') as distributed
           from resq.material_contribution_lines l
           join resq.material_contributions c on c.id=l.contribution_id
           where l.contribution_id=$1 and l.need_id=$2 and c.campaign_id=$3
           for update of l`,
          [body.contributionId, body.needId, campaignId],
        );
        if (!line.rows[0]) {
          throw new BadRequestException('El aporte no incluye esa necesidad');
        }
        try {
          assertDistributable({
            quantityReceived: line.rows[0].received as string,
            quantityDistributed: line.rows[0].distributed as string,
            quantity,
          });
        } catch (error) {
          badRequest(error);
        }
      }
      const inserted = await db.query(
        `insert into resq.material_distributions(
           campaign_id, need_id, contribution_id, package_id, quantity, note, actor, demo
         ) values ($1,$2,$3,$4,$5::numeric,$6,$7,$8)
         returning id, campaign_id, need_id, quantity::text, demo, created_at`,
        [
          campaignId,
          body.needId,
          body.contributionId ?? null,
          body.packageId ?? null,
          quantity,
          body.note?.trim() ?? '',
          user,
          campaign.rows[0].demo === true,
        ],
      );
      if (body.contributionId) {
        await this.maybeDistributed(db, body.contributionId, user);
      }
      await refreshNeedLifecycle(db, body.needId);
      const row = inserted.rows[0];
      return {
        id: row.id as string,
        campaignId: row.campaign_id as string,
        needId: row.need_id as string,
        quantity: formatQuantity(Number(row.quantity)),
        demo: row.demo === true,
        createdAt: iso(row.created_at as string),
      };
    });
  }

  async listChat(user: string, contributionId: string): Promise<MaterialChatThread> {
    return this.database.transaction(async (db) => {
      const access = await this.chatAccess(db, user, contributionId);
      return this.messages(db, access.threadId, contributionId, user);
    });
  }

  async postChat(user: string, contributionId: string, text: string) {
    return this.database.transaction(async (db) => {
      const access = await this.chatAccess(db, user, contributionId);
      await db.query(
        `insert into resq.chat_messages(thread_id, author_user_id, body)
         values ($1,$2,$3)`,
        [access.threadId, user, text.trim()],
      );
      return this.messages(db, access.threadId, contributionId, user);
    });
  }

  private async chatAccess(
    db: PoolClient,
    user: string,
    contributionId: string,
  ) {
    await activeProfile(db, user);
    const { rows } = await db.query(
      `select id, donor_user_id, organization_id
       from resq.chat_threads where contribution_id=$1`,
      [contributionId],
    );
    const thread = rows[0];
    if (!thread) throw new NotFoundException('Chat no disponible');
    if (thread.donor_user_id === user) {
      return { threadId: thread.id as string };
    }
    try {
      await this.requireOrgManager(db, user, thread.organization_id as string);
    } catch (error) {
      if (error instanceof ForbiddenException || error instanceof NotFoundException) {
        throw new ForbiddenException('Sin acceso al chat de este aporte');
      }
      throw error;
    }
    return { threadId: thread.id as string };
  }

  private async messages(
    db: PoolClient,
    threadId: string,
    contributionId: string,
    user: string,
  ): Promise<MaterialChatThread> {
    const { rows } = await db.query(
      `select id, author_user_id, body, created_at
       from resq.chat_messages
       where thread_id=$1
       order by created_at asc, id asc
       limit 200`,
      [threadId],
    );
    return {
      threadId,
      contributionId,
      messages: rows.map((row) => ({
        id: Number(row.id),
        authorUserId: row.author_user_id as string,
        body: row.body as string,
        createdAt: iso(row.created_at as string),
        mine: row.author_user_id === user,
      })),
    };
  }

  private async maybeDistributed(
    db: PoolClient,
    contributionId: string,
    actor: string,
  ) {
    const lines = await db.query(
      `select l.need_id, l.quantity::text, l.quantity_received::text,
              l.quantity_cancelled::text,
              coalesce((
                select sum(d.quantity)::text from resq.material_distributions d
                where d.contribution_id=l.contribution_id and d.need_id=l.need_id
              ), '0') as distributed
       from resq.material_contribution_lines l
       where l.contribution_id=$1`,
      [contributionId],
    );
    const ready = lines.rows.every((row) => {
      const quantity = parseQuantity(row.quantity as string);
      const received = parseQuantity(row.quantity_received as string);
      const cancelled = parseQuantity(row.quantity_cancelled as string);
      const distributed = parseQuantity(row.distributed as string);
      const closed = received + cancelled + 0.00005 >= quantity;
      return closed && distributed + 0.00005 >= received;
    });
    if (!ready || !lines.rows.length) return;
    const current = await db.query(
      `select status from resq.material_contributions where id=$1 for update`,
      [contributionId],
    );
    const from = current.rows[0]?.status as string | undefined;
    if (!from || from === 'distributed' || from === 'cancelled') return;
    await db.query(
      `update resq.material_contributions
       set status='distributed', updated_at=now() where id=$1`,
      [contributionId],
    );
    await this.event(db, contributionId, actor, {
      kind: 'distributed',
      fromStatus: from,
      toStatus: 'distributed',
      note: 'La cantidad recibida de este aporte quedó distribuida',
    });
  }

  private async rollupContribution(
    db: PoolClient,
    contributionId: string,
    previous: string,
  ): Promise<string> {
    if (previous === 'cancelled' || previous === 'distributed') return previous;
    const lines = await db.query(
      `select quantity::text, quantity_received::text, quantity_cancelled::text
       from resq.material_contribution_lines where contribution_id=$1`,
      [contributionId],
    );
    let received = 0;
    let pending = 0;
    for (const row of lines.rows) {
      const quantity = parseQuantity(row.quantity as string);
      const got = parseQuantity(row.quantity_received as string);
      const cancelled = parseQuantity(row.quantity_cancelled as string);
      received += got;
      pending += Math.max(0, quantity - got - cancelled);
    }
    const packages = await db.query(
      `select p.status from resq.material_packages p
       join resq.material_shipments s on s.id=p.shipment_id
       where s.contribution_id=$1`,
      [contributionId],
    );
    let next: MaterialContributionStatus = 'registered';
    if (pending <= 0.00005 && received > 0) next = 'received';
    else if (received > 0) next = 'partially_received';
    else if (packages.rows.some((row) => row.status === 'in_transit')) {
      next = 'in_transit';
    } else if (packages.rows.length > 0) next = 'packaged';
    await db.query(
      `update resq.material_contributions
       set status=$2, updated_at=now() where id=$1`,
      [contributionId, next],
    );
    return next;
  }

  private async event(
    db: PoolClient,
    contributionId: string,
    actor: string,
    input: {
      kind: string;
      fromStatus?: string | null;
      toStatus?: string | null;
      note: string;
      packageId?: string | null;
    },
  ) {
    await db.query(
      `insert into resq.material_flow_events(
         contribution_id, package_id, actor, kind, from_status, to_status, note
       ) values ($1,$2,$3,$4,$5,$6,$7)`,
      [
        contributionId,
        input.packageId ?? null,
        actor,
        input.kind,
        input.fromStatus ?? null,
        input.toStatus ?? null,
        input.note.slice(0, 1000),
      ],
    );
  }

  private presentPoint(row: {
    id: string;
    campaign_id: string;
    kind: string;
    name: string;
    address: string;
    instructions: string;
    demo: boolean;
  }): MaterialPointPublic {
    return {
      id: row.id,
      campaignId: row.campaign_id,
      kind: row.kind as PointKind,
      name: row.name,
      address: row.address,
      instructions: row.instructions,
      demo: row.demo === true,
    };
  }

  private presentSummary(row: {
    id: string;
    public_code: string;
    campaign_id: string;
    campaign_name: string;
    organization_name: string;
    status: string;
    delivery_mode: string;
    demo: boolean;
    created_at: string;
    item_count: number;
  }): MaterialContributionSummary {
    return {
      id: row.id,
      publicCode: row.public_code,
      campaignId: row.campaign_id,
      campaignName: row.campaign_name,
      organizationName: row.organization_name,
      status: row.status as MaterialContributionStatus,
      deliveryMode: row.delivery_mode as ContributionDeliveryMode,
      itemCount: Number(row.item_count),
      demo: row.demo === true,
      createdAt: iso(row.created_at),
    };
  }

  private async detail(
    db: PoolClient,
    id: string,
    includeContact: boolean,
  ): Promise<MaterialContributionDetail> {
    const header = await db.query(
      `select c.id, c.public_code, c.campaign_id, camp.name as campaign_name,
              o.name as organization_name, c.status, c.delivery_mode, c.demo,
              c.created_at, c.updated_at, c.contact_name, c.contact_phone, c.contact_note,
              p.id as point_id, p.campaign_id as point_campaign_id, p.kind as point_kind,
              p.name as point_name, p.address as point_address,
              p.instructions as point_instructions, p.demo as point_demo
       from resq.material_contributions c
       join resq.campaigns camp on camp.id=c.campaign_id
       join resq.organizations o on o.id=camp.organization_id
       left join resq.material_points p on p.id=c.point_id
       where c.id=$1`,
      [id],
    );
    const row = header.rows[0];
    if (!row) throw new NotFoundException('Aporte no encontrado');
    const lineRows = await db.query(
      `select l.id, l.need_id, n.item_label, n.unit, l.quantity::text,
              l.quantity_received::text, l.quantity_cancelled::text, l.characteristics,
              coalesce((
                select sum(pc.quantity)::text
                from resq.material_package_contents pc
                join resq.material_packages pk on pk.id=pc.package_id
                join resq.material_shipments s on s.id=pk.shipment_id
                where s.contribution_id=l.contribution_id and pc.line_id=l.id
              ), '0') as packaged
       from resq.material_contribution_lines l
       join resq.campaign_needs n on n.id=l.need_id
       where l.contribution_id=$1
       order by n.priority, n.id`,
      [id],
    );
    const packageRows = await db.query(
      `select p.id, p.public_code, p.status
       from resq.material_packages p
       join resq.material_shipments s on s.id=p.shipment_id
       where s.contribution_id=$1
       order by p.created_at, p.id`,
      [id],
    );
    const contentRows = packageRows.rows.length
      ? await db.query(
          `select pc.id, pc.package_id, pc.line_id, n.item_label, n.unit,
                  pc.quantity::text, pc.quantity_accepted::text
           from resq.material_package_contents pc
           join resq.material_contribution_lines l on l.id=pc.line_id
           join resq.campaign_needs n on n.id=l.need_id
           where pc.package_id = any($1::uuid[])
           order by n.priority, n.id`,
          [packageRows.rows.map((item) => item.id)],
        )
      : { rows: [] };
    const eventRows = await db.query(
      `select id, kind, from_status, to_status, note, occurred_at
       from resq.material_flow_events
       where contribution_id=$1
       order by occurred_at asc, id asc`,
      [id],
    );
    const lines: MaterialContributionLineView[] = lineRows.rows.map((line) => ({
      id: line.id as string,
      needId: line.need_id as string,
      itemLabel: line.item_label as string,
      unit: line.unit as MaterialUnit,
      quantity: formatQuantity(Number(line.quantity)),
      quantityReceived: formatQuantity(Number(line.quantity_received)),
      quantityCancelled: formatQuantity(Number(line.quantity_cancelled)),
      quantityPackaged: formatQuantity(Number(line.packaged)),
      characteristics: (line.characteristics as string | null) ?? null,
    }));
    const packages: MaterialPackageView[] = packageRows.rows.map((pkg) => ({
      id: pkg.id as string,
      publicCode: pkg.public_code as string,
      status: pkg.status as PackageStatus,
      contents: contentRows.rows
        .filter((content) => content.package_id === pkg.id)
        .map((content) => ({
          id: content.id as string,
          lineId: content.line_id as string,
          itemLabel: content.item_label as string,
          unit: content.unit as MaterialUnit,
          quantity: formatQuantity(Number(content.quantity)),
          quantityAccepted: formatQuantity(Number(content.quantity_accepted)),
        })),
    }));
    const events: MaterialFlowEvent[] = eventRows.rows.map((event) => ({
      id: Number(event.id),
      kind: event.kind as string,
      fromStatus: (event.from_status as string | null) ?? null,
      toStatus: (event.to_status as string | null) ?? null,
      note: event.note as string,
      occurredAt: iso(event.occurred_at as string),
    }));
    const summary = this.presentSummary({
      ...row,
      item_count: lines.length,
    });
    return {
      ...summary,
      point: row.point_id
        ? this.presentPoint({
            id: row.point_id as string,
            campaign_id: row.point_campaign_id as string,
            kind: row.point_kind as string,
            name: row.point_name as string,
            address: row.point_address as string,
            instructions: row.point_instructions as string,
            demo: row.point_demo === true,
          })
        : null,
      lines,
      packages,
      events,
      updatedAt: iso(row.updated_at as string),
      ...(includeContact
        ? {
            contactName: (row.contact_name as string | null) ?? null,
            contactPhone: (row.contact_phone as string | null) ?? null,
            contactNote: (row.contact_note as string | null) ?? null,
          }
        : {}),
    };
  }
}
