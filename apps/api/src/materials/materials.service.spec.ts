import { describe, expect, it, vi } from 'vitest';
import type { PoolClient } from 'pg';
import { MaterialsService } from './service.js';
import { TrackingService } from './tracking.service.js';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';

const USER = 'user-1';
const ORG = 'org-1';
const CAMPAIGN = 'campaign-1';

const needRow = {
  id: 'n-1', campaign_id: CAMPAIGN, kind: 'material', title: 'Water',
  description: 'Clean water', item_label: 'Bottle', presentation: null, unit: 'units',
  quantity_requested: '100', amount_requested: null, asset_code: null, priority: 1,
  instructions: 'Deliver on site', status: 'active',
};

const pledgeDetailRow = {
  id: 'p-1', need_id: 'n-1', campaign_id: CAMPAIGN, campaign_name: 'Emergency supplies',
  organization_name: 'ResQ NGO', item_label: 'Bottle', unit: 'units', instructions: 'i',
  quantity_pledged: '20', quantity_received_accepted: '0', quantity_cancelled: '0',
  status: 'pending_delivery', delivery_mode: 'dropoff', characteristics: null,
  created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
  donor_user_id: USER, contact_name: null, contact_phone: null, contact_note: null,
  organization_id: ORG,
};

type MakeDbOpts = {
  need?: Record<string, unknown>;
  existingPledge?: boolean;
  pledgeAggs?: Record<string, unknown>[];
  pledgeRow?: Record<string, unknown>;
  campaignStatus?: string;
  points?: Record<string, unknown>[];
};

function makeDb(opts: MakeDbOpts = {}) {
  const query = vi.fn(async (sql: string): Promise<{ rows: Record<string, unknown>[]; rowCount?: number }> => {
    if (sql.includes('insert into resq.profiles(id)')) return { rows: [] };
    if (sql.includes('select active from resq.profiles')) return { rows: [{ active: true }] };
    if (sql.includes('select o.kind from resq.memberships m')) return { rows: [{ kind: 'ngo' }] };
    if (sql.includes('from resq.material_pledges p') && sql.includes('where p.donor_user_id')) {
      return { rows: opts.existingPledge ? [{ id: 'p-1' }] : [] };
    }
    if (sql.includes('from resq.campaign_needs n') && sql.includes('join resq.campaigns c')) {
      return { rows: [{ ...(opts.need ?? needRow), campaign_status: opts.campaignStatus ?? 'active', organization_id: ORG }] };
    }
    if (sql.includes('from resq.material_pledges where need_id')) {
      return { rows: opts.pledgeAggs ?? [] };
    }
    if (sql.includes('from resq.material_contribution_lines where need_id')) {
      return { rows: opts.pledgeAggs ?? [] };
    }
    if (sql.includes('SAVEPOINT material_contribution_lines')) return { rows: [] };
    if (sql.includes('RELEASE SAVEPOINT material_contribution_lines')) return { rows: [] };
    if (sql.includes('ROLLBACK TO SAVEPOINT material_contribution_lines')) return { rows: [] };
    if (sql.includes('insert into resq.material_pledges(')) return { rows: [{ id: 'p-1' }] };
    if (sql.includes('insert into resq.material_pledge_events')) return { rows: [] };
    if (sql.includes('from resq.material_pledges p') && sql.includes('where p.id=$1')) {
      return { rows: [opts.pledgeRow ?? pledgeDetailRow] };
    }
    if (sql.includes('from resq.material_pledge_events')) return { rows: [] };
    if (sql.includes('update resq.material_pledges')) return { rows: [] };
    if (sql.includes('from resq.material_pledges p') && sql.includes('join resq.campaign_needs n') && sql.includes('for update of p')) {
      return { rows: [opts.pledgeRow ?? pledgeDetailRow] };
    }
    if (sql.includes('from resq.material_pledges p') && sql.includes('join resq.campaign_needs n') && sql.includes('join resq.campaigns c')) {
      return { rows: [opts.pledgeRow ?? pledgeDetailRow] };
    }
    if (sql.includes('from resq.campaigns where id=') && sql.includes("status in ('active','paused','closed')")) {
      const visible = !opts.campaignStatus || ['active', 'paused', 'closed'].includes(opts.campaignStatus);
      return { rows: visible ? [{ id: CAMPAIGN }] : [] };
    }
    if (sql.includes('from resq.campaigns where id=')) {
      return { rows: [{ id: CAMPAIGN, organization_id: ORG, status: opts.campaignStatus ?? 'active', name: 'Emergency supplies', demo: false }] };
    }
    if (sql.includes('from resq.material_points')) return { rows: opts.points ?? [] };
    if (sql.includes('insert into resq.material_points')) return { rows: [{ id: 'pt-1', campaign_id: CAMPAIGN, kind: 'dropoff', name: 'P', address: 'A', instructions: '', demo: false }] };
    if (sql.includes('from resq.campaign_needs where id=$1')) return { rows: [opts.need ?? needRow] };
    if (sql.includes('from resq.material_contributions c')) return { rows: [] };
    return { rows: [] };
  });
  const client = { query };
  const database = { transaction: (fn: (client: PoolClient) => unknown) => fn(client as unknown as PoolClient) };
  return { query, database: database as unknown as IdentityDatabase };
}

function setup(opts: MakeDbOpts = {}) {
  const { query, database } = makeDb(opts);
  const identity = { requireAccess: vi.fn() } as unknown as IdentityService;
  const materials = new MaterialsService(database, identity);
  const tracking = new TrackingService(database, identity);
  return { materials, tracking, query, identity };
}

describe('MaterialsService.listPublicNeeds', () => {
  it('Given a campaign that is not public, when listing needs, then it is not found', async () => {
    const { materials } = setup({ campaignStatus: 'draft' });
    await expect(materials.listPublicNeeds(CAMPAIGN)).rejects.toThrow('no disponible');
  });
});

describe('MaterialsService.createPledge', () => {
  it('Given an overcommitted need, when pledging, then it conflicts', async () => {
    const { materials } = setup({ need: { ...needRow, quantity_requested: '10' } });
    await expect(
      materials.createPledge(USER, { needId: 'n-1', quantity: '20', idempotencyKey: 'k1' }),
    ).rejects.toThrow('Solo quedan');
  });

  it('Given a campaign that is not active, when pledging, then it is a bad request', async () => {
    const { materials } = setup({ need: needRow, campaignStatus: 'paused' });
    await expect(
      materials.createPledge(USER, { needId: 'n-1', quantity: '5', idempotencyKey: 'k1' }),
    ).rejects.toThrow('no admite nuevos aportes materiales');
  });

  it('Given the same idempotency key, when pledging again, then it returns the existing pledge', async () => {
    const { materials } = setup({ existingPledge: true });
    const detail = await materials.createPledge(USER, { needId: 'n-1', quantity: '5', idempotencyKey: 'k1' });
    expect(detail).toMatchObject({ id: 'p-1', status: 'pending_delivery' });
  });

  it('Given a valid pledge, when pledging, then it records the pledge and its event', async () => {
    const { materials, query } = setup();
    const detail = await materials.createPledge(USER, { needId: 'n-1', quantity: '20', idempotencyKey: 'k1' });
    expect(detail).toMatchObject({ id: 'p-1', quantityPledged: '20' });
    expect(query.mock.calls.some(([sql]) => sql.includes('insert into resq.material_pledges('))).toBe(true);
    expect(query.mock.calls.some(([sql]) => sql.includes('insert into resq.material_pledge_events'))).toBe(true);
  });
});

describe('MaterialsService.cancelPending', () => {
  it('Given a pledge owned by another donor, when cancelling, then it is not found', async () => {
    const { materials } = setup({ pledgeRow: { ...pledgeDetailRow, donor_user_id: 'other' } });
    await expect(materials.cancelPending(USER, 'p-1')).rejects.toThrow('no encontrado');
  });

  it('Given a pledge that already closed, when cancelling, then it is a bad request', async () => {
    const { materials } = setup({ pledgeRow: { ...pledgeDetailRow, status: 'received' } });
    await expect(materials.cancelPending(USER, 'p-1')).rejects.toThrow('Solo se pueden cancelar');
  });

  it('Given a cancellable pending pledge, when cancelling, then it marks it cancelled', async () => {
    const { materials } = setup();
    const detail = await materials.cancelPending(USER, 'p-1', 'Changed mind');
    expect(detail).toMatchObject({ id: 'p-1' });
  });
});

describe('MaterialsService.receive', () => {
  it('Given a pledge that is already closed, when receiving, then it is a bad request', async () => {
    const { materials } = setup({ pledgeRow: { ...pledgeDetailRow, status: 'cancelled' } });
    await expect(
      materials.receive(USER, 'p-1', { acceptQuantity: '5', cancelRemainder: false }),
    ).rejects.toThrow('ya está cerrado');
  });

  it('Given a valid partial receive, when receiving, then it accepts the quantity', async () => {
    const { materials } = setup();
    const detail = await materials.receive(USER, 'p-1', { acceptQuantity: '8', cancelRemainder: false });
    expect(detail).toMatchObject({ id: 'p-1' });
  });
});

describe('MaterialsService.rejectRemainder', () => {
  it('Given a pledge with no pending remainder, when rejecting, then it is a bad request', async () => {
    const { materials } = setup({ pledgeRow: { ...pledgeDetailRow, quantity_received_accepted: '20' } });
    await expect(materials.rejectRemainder(USER, 'p-1')).rejects.toThrow('No hay remanente pendiente');
  });
});

describe('TrackingService.lookupCode', () => {
  it('Given a malformed public code, when looking up, then it is a bad request', async () => {
    const { tracking } = setup();
    await expect(tracking.lookupCode('not-a-code')).rejects.toThrow('Código público inválido');
  });

  it('Given an unknown package code, when looking up, then it is not found', async () => {
    const { tracking } = setup();
    await expect(tracking.lookupCode('PK-AB2C-DE3F')).rejects.toThrow('Código no encontrado');
  });
});

describe('TrackingService.createContribution', () => {
  it('Given a campaign that is not active, when creating a contribution, then it is a bad request', async () => {
    const { tracking } = setup({ campaignStatus: 'paused' });
    await expect(
      tracking.createContribution(USER, { campaignId: CAMPAIGN, lines: [{ needId: 'n-1', quantity: '5' }], idempotencyKey: 'k1' }),
    ).rejects.toThrow('no admite nuevos aportes materiales');
  });

  it('Given a campaign with delivery points but no point selected, when creating, then it requires a point', async () => {
    const { tracking } = setup({ points: [{ id: 'pt-1', kind: 'dropoff' }] });
    await expect(
      tracking.createContribution(USER, { campaignId: CAMPAIGN, lines: [{ needId: 'n-1', quantity: '5' }], idempotencyKey: 'k1' }),
    ).rejects.toThrow('Elegí un punto');
  });
});
