import { describe, expect, it, vi } from 'vitest';
import type { PoolClient } from 'pg';
import { TransparencyService } from './service.js';
import { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { MaterialsService } from '../materials/service.js';

const CAMPAIGN = 'campaign-1';
const ORG = 'org-1';
const CONTRACT = 'C' + 'B'.repeat(55);
const USER = 'user-1';

const campaignRow = {
  id: CAMPAIGN,
  name: 'Emergency supplies',
  organization_id: ORG,
  organization_name: 'ResQ NGO',
  location: 'Costa Rica',
  emergency_description: 'Flood relief',
  beneficiary_description: 'Families',
  fund_purpose: 'kits',
  status: 'active',
  escrow_status: 'ready',
  escrow_contract_id: CONTRACT,
  goal_amount: '100.0000000',
  updated_at: '2026-01-01T00:00:00Z',
};

type MakeDbOpts = {
  campaign?: Record<string, unknown> | null;
  raised?: string;
  disbursed?: string;
  refunded?: string;
  syncRow?: Record<string, unknown>;
  total?: number;
  movementsRows?: Record<string, unknown>[];
  disbursementStatus?: string;
  disbursementsRows?: Record<string, unknown>[];
  evidencesRows?: Record<string, unknown>[];
  confirmedDisbursements?: number;
  suppliersPaid?: number;
  evidencesApproved?: number;
};

function makeDb(opts: MakeDbOpts = {}) {
  const query = vi.fn(async (sql: string): Promise<{ rows: Record<string, unknown>[] }> => {
    if (sql.includes('insert into resq.profiles(id)')) return { rows: [] };
    if (sql.includes('select active from resq.profiles')) return { rows: [{ active: true }] };
    if (sql.includes('select o.kind from resq.memberships m')) return { rows: [{ kind: 'ngo' }] };
    if (sql.includes('from resq.organizations o on o.id')) return { rows: [{ kind: 'ngo' }] };
    if (sql.includes("status='refunded'")) return { rows: [{ value: opts.refunded ?? '0' }] };
    if (sql.includes('from resq.campaign_disbursements') && sql.includes('coalesce(sum')) {
      return { rows: [{ value: opts.disbursed ?? '0' }] };
    }
    if (sql.includes('from resq.campaign_disbursements') && sql.includes("status='confirmed'") && sql.includes('recipient_org_id is not null')) {
      return { rows: [{ total: opts.suppliersPaid ?? 0 }] };
    }
    if (sql.includes('from resq.campaign_disbursements') && sql.includes("status='confirmed'")) {
      return { rows: [{ total: opts.confirmedDisbursements ?? 0 }] };
    }
    if (sql.includes('from resq.campaign_evidences') && sql.includes("review_status='approved'")) {
      return { rows: [{ total: opts.evidencesApproved ?? 0 }] };
    }
    if (sql.includes('from resq.campaign_contributions')) return { rows: [{ value: opts.raised ?? '0' }] };
    if (sql.includes('from resq.campaign_sync_state')) return { rows: [opts.syncRow ?? {
      sync_status: 'local_only', last_synced_at: null, last_error: null, source_note: 'Registro local', updated_at: '2026-01-01T00:00:00Z',
    }] };
    if (sql.includes('from resq.campaigns c') && sql.includes('join resq.organizations')) {
      return { rows: [opts.campaign ?? campaignRow] };
    }
    if (sql.includes('from resq.campaigns where id=')) {
      return { rows: [opts.campaign ?? campaignRow] };
    }
    if (sql.includes('select count(*)::int as total')) return { rows: [{ total: opts.total ?? 0 }] };
    if (sql.includes('from resq.campaign_disbursements') && sql.includes('order by requested_at')) {
      return { rows: opts.disbursementsRows ?? [] };
    }
    if (sql.includes('from resq.campaign_evidences e')) return { rows: opts.evidencesRows ?? [] };
    if (sql.includes('from resq.campaigns')) return { rows: [opts.campaign ?? campaignRow] };
    if (sql.includes('from resq.campaign_disbursements')) {
      return { rows: [{ id: 'd-1', status: opts.disbursementStatus ?? 'requested' }] };
    }
    return { rows: [] };
  });
  const client = { query };
  const database = { transaction: (fn: (client: PoolClient) => unknown) => fn(client as unknown as PoolClient) };
  return { query, database: database as unknown as IdentityDatabase };
}

function setup(opts: MakeDbOpts = {}, materialsImpl?: unknown) {
  const { query, database } = makeDb(opts);
  const identity = { requireAccess: vi.fn() } as unknown as IdentityService;
  const materials = { listNeedsForCampaign: vi.fn().mockResolvedValue(materialsImpl ?? []) } as unknown as MaterialsService;
  const service = new TransparencyService(database, identity, materials);
  return { service, query, identity, materials };
}

describe('TransparencyService.getTransparency', () => {
  it('Given a public campaign, when reading transparency, then it returns campaign, metrics, materials and sync', async () => {
    const { service, materials } = setup({
      campaign: campaignRow,
      raised: '100', disbursed: '40', refunded: '0',
    });
    const result = await service.getTransparency(CAMPAIGN);
    expect(result.campaign.id).toBe(CAMPAIGN);
    expect(result.metrics).toMatchObject({ raisedConfirmed: '100', disbursedConfirmed: '40', inCustody: '60' });
    expect(result.links.stellarContract).toContain('/contract/');
    expect(result.sync.status).toBe('local_only');
    expect(materials.listNeedsForCampaign).toHaveBeenCalled();
    expect(result.metrics.impact).toEqual({
      disbursementsConfirmed: 0,
      suppliersPaid: 0,
      evidencesApproved: 0,
    });
  });

  it('Given confirmed disbursements and approved evidences, when reading transparency, then it returns impact metrics', async () => {
    const { service } = setup({
      campaign: campaignRow,
      raised: '100', disbursed: '40', refunded: '0',
      confirmedDisbursements: 4,
      suppliersPaid: 3,
      evidencesApproved: 7,
    });
    const result = await service.getTransparency(CAMPAIGN);
    expect(result.metrics.impact).toEqual({
      disbursementsConfirmed: 4,
      suppliersPaid: 3,
      evidencesApproved: 7,
    });
  });

  it('Given a campaign that is not public, when reading transparency, then it is not found', async () => {
    const { service } = setup({ campaign: { ...campaignRow, status: 'draft' } });
    await expect(service.getTransparency(CAMPAIGN)).rejects.toThrow('no disponible');
  });
});

describe('TransparencyService.createDisbursement', () => {
  it('Given an amount above registered custody, when creating, then it is a bad request', async () => {
    const { service } = setup({ campaign: { ...campaignRow, escrow_contract_id: null } });
    await expect(
      service.createDisbursement(USER, CAMPAIGN, { amount: '50', recipientLabel: 'Org', justification: 'Delivery', demo: false }),
    ).rejects.toThrow('supera los fondos');
  });

  it('Given a non-escrow campaign with available custody, when creating, then it records the disbursement', async () => {
    const { service, query } = setup({
      campaign: { ...campaignRow, escrow_contract_id: null },
      raised: '100', disbursed: '0', refunded: '0',
    });
    const result = await service.createDisbursement(USER, CAMPAIGN, { amount: '50', recipientLabel: 'Org', justification: 'Delivery', demo: false });
    expect(result.id).toBeTruthy();
    expect(query.mock.calls.some(([sql]) => sql.includes('insert into resq.campaign_disbursements'))).toBe(true);
  });

  it('Given a campaign that already has an escrow, when creating, then it defers to custody', async () => {
    const { service } = setup({ campaign: campaignRow });
    await expect(
      service.createDisbursement(USER, CAMPAIGN, { amount: '50', recipientLabel: 'Org', justification: 'Delivery', demo: false }),
    ).rejects.toThrow('se registran mediante custodia');
  });
});

describe('TransparencyService.transitionDisbursement', () => {
  it('Given an invalid status transition, when transitioning, then it is a bad request', async () => {
    const { service } = setup({ campaign: { ...campaignRow, escrow_contract_id: null }, disbursementStatus: 'requested' });
    await expect(
      service.transitionDisbursement(USER, CAMPAIGN, 'd-1', 'confirmed', 'reason'),
    ).rejects.toThrow('No se puede pasar');
  });

  it('Given a request to confirm via transition, when transitioning, then it points to the on-chain endpoint', async () => {
    const { service } = setup({ campaign: { ...campaignRow, escrow_contract_id: null }, disbursementStatus: 'submitted' });
    await expect(
      service.transitionDisbursement(USER, CAMPAIGN, 'd-1', 'confirmed', 'reason'),
    ).rejects.toThrow('endpoint de confirmación on-chain');
  });

  it('Given a valid forward transition, when transitioning, then it updates and logs the event', async () => {
    const { service, query } = setup({ campaign: { ...campaignRow, escrow_contract_id: null }, disbursementStatus: 'approved' });
    const result = await service.transitionDisbursement(USER, CAMPAIGN, 'd-1', 'submitted', 'Sent to network');
    expect(result).toMatchObject({ id: 'd-1', status: 'submitted' });
    expect(query.mock.calls.some(([sql]) => sql.includes('insert into resq.campaign_disbursement_events'))).toBe(true);
  });
});

describe('TransparencyService.confirmDisbursement', () => {
  it('Given a disbursement that is not submitted or approved, when confirming, then it is a bad request', async () => {
    const { service } = setup({ campaign: { ...campaignRow, escrow_contract_id: null }, disbursementStatus: 'requested' });
    await expect(
      service.confirmDisbursement(USER, CAMPAIGN, 'd-1', 'a'.repeat(64), 0, 'confirmed on-chain'),
    ).rejects.toThrow('Solo se confirma');
  });

  it('Given a submitted disbursement, when confirming, then it marks it confirmed and returns an explorer link', async () => {
    const { service } = setup({ campaign: { ...campaignRow, escrow_contract_id: null }, disbursementStatus: 'submitted' });
    const result = await service.confirmDisbursement(USER, CAMPAIGN, 'd-1', 'a'.repeat(64), 0, 'confirmed on-chain');
    expect(result).toMatchObject({ id: 'd-1', status: 'confirmed' });
    expect(result.explorerUrl).toContain('/tx/');
  });
});

describe('TransparencyService.createEvidence', () => {
  it('Given a public evidence still in submitted review, when creating, then it is a bad request', async () => {
    const { service } = setup({ campaign: { ...campaignRow, escrow_contract_id: null } });
    await expect(
      service.createEvidence(USER, CAMPAIGN, { title: 'T', description: 'D', fileKind: 'image', visibility: 'public', reviewStatus: 'submitted' }),
    ).rejects.toThrow('debe estar revisada');
  });

  it('Given a public file evidence without a URL, when creating, then it is a bad request', async () => {
    const { service } = setup({ campaign: { ...campaignRow, escrow_contract_id: null } });
    await expect(
      service.createEvidence(USER, CAMPAIGN, { title: 'T', description: 'D', fileKind: 'image', visibility: 'public', reviewStatus: 'approved' }),
    ).rejects.toThrow('requieren una URL HTTPS');
  });

  it('Given a valid evidence, when creating, then it records it', async () => {
    const { service, query } = setup({ campaign: { ...campaignRow, escrow_contract_id: null } });
    const result = await service.createEvidence(USER, CAMPAIGN, {
      title: 'Receipt', description: 'Proof', fileKind: 'document', visibility: 'private', reviewStatus: 'submitted',
      publicUrl: 'https://example.com/file.pdf', mimeType: 'application/pdf', contentHash: 'abc',
    });
    expect(result.id).toBeTruthy();
    expect(query.mock.calls.some(([sql]) => sql.includes('insert into resq.campaign_evidences'))).toBe(true);
  });
});

describe('TransparencyService.markSyncError', () => {
  it('Given a public campaign, when marking a sync error, then it persists the error state', async () => {
    const { service, query } = setup();
    const result = await service.markSyncError(CAMPAIGN, 'upstream failed');
    expect(result).toEqual({ ok: true });
    expect(query.mock.calls.some(([sql]) => sql.includes("sync_status='error'"))).toBe(true);
  });
});
