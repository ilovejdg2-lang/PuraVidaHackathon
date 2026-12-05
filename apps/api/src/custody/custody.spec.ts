import { describe, expect, it, vi } from 'vitest';
import type { PoolClient } from 'pg';
import type { IdentityDatabase } from '../identity/database.js';
import type { IdentityService } from '../identity/service.js';
import { CustodyService } from './service.js';
import { TrustlessWork, USDC_ISSUER } from './trustless-work.js';

const org = 'org-1', campaignId = 'campaign-1', contractId = 'contract-1';
const receiver = 'receiver-wallet', approver = 'approver-wallet', signer = 'release-wallet';
const chain = {
  contractId, engagementId: campaignId, amount: 100, released: false,
  dispute: { isDisputed: false }, trustline: { symbol: 'USDC', address: USDC_ISSUER },
  roles: { receiver, approvers: [approver], releaseSigners: [signer] },
  milestones: [{ approvals: { target: 1, approvalCount: 0, approvedBy: [] as string[] } }],
};

function setup(overrides: Record<string, unknown> = {}) {
  const db = { query: vi.fn(async (sql: string): Promise<{ rows: Record<string, unknown>[] }> => {
    if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId, status: 'active' }] };
    if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
    if (sql.includes('from resq.campaign_disbursements')) return { rows: [] };
    if (sql.includes('from resq.wallets')) return { rows: [] };
    if (sql.includes('from resq.campaign_evidences')) return { rows: [{ id: 'evidence-1' }] };
    return { rows: [] };
  }) };
  const database = { transaction: (fn: (client: PoolClient) => unknown) => fn(db as unknown as PoolClient) } as IdentityDatabase;
  const identity = { requireAccess: vi.fn() } as unknown as IdentityService;
  const tw = { state: vi.fn().mockResolvedValue(chain), financial: vi.fn().mockResolvedValue({ totalDeposited: '100', totalReleased: '0' }),
    balance: vi.fn().mockResolvedValue('100.0000000'), buildRelease: vi.fn(), buildApproval: vi.fn() };
  Object.assign(tw, overrides);
  return { service: new CustodyService(database, identity, tw as unknown as TrustlessWork), db, tw, identity };
}

describe('Custody', () => {
  it('Given indexer and live chain, when reading balances, then distinguish their sources', async () => {
    const { service } = setup();
    const balances = await service.balances(campaignId);
    expect(balances).toMatchObject({ raised: '100', available: '100', disbursed: '0' });
    expect(balances.source.available).toContain('on-chain');
  });

  it('Given insufficient on-chain funds, when requesting, then do not insert a disbursement', async () => {
    const { service, db } = setup({ balance: vi.fn().mockResolvedValue('50.0000000') });
    await expect(service.request('operator', campaignId, 'Documented delivery of requested supplies', ['evidence-1']))
      .rejects.toThrow('La custodia debe igualar');
    expect(db.query.mock.calls.some(([sql]) => sql.includes('insert into resq.campaign_disbursements'))).toBe(false);
  });

  it('Given a beneficiary that changed, when requesting, then reject the escrow', async () => {
    const { service } = setup({ state: vi.fn().mockResolvedValue({ ...chain, roles: { ...chain.roles, receiver: 'other-wallet' } }) });
    await expect(service.request('operator', campaignId, 'Documented delivery of requested supplies', ['evidence-1']))
      .rejects.toThrow('El escrow no coincide');
  });

  it('Given a wallet not linked to the verifier, when reviewing, then refuse approval', async () => {
    const { service, tw } = setup();
    await expect(service.review('outsider', campaignId, 'release-1', approver)).rejects.toThrow('no está vinculada');
    expect(tw.buildRelease).not.toHaveBeenCalled();
  });

  it('Given a linked verifier but no approval on chain, when reviewing, then deny payout', async () => {
    const { service, db } = setup();
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId }] };
      if (sql.includes('from resq.wallets')) return { rows: [{ '?column?': 1 }] };
      if (sql.includes('from resq.campaign_disbursements')) return { rows: [{ status: 'requested', requested_by: 'operator' }] };
      if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
      return { rows: [] };
    });
    await expect(service.review('verifier', campaignId, 'release-1', approver)).rejects.toThrow('todavía no está confirmada');
    expect(db.query.mock.calls.some(([sql]) => sql.includes("set status='approved'"))).toBe(false);
  });

  it('Given a wallet linked to the independent verifier, when preparing approval, then request only milestone zero', async () => {
    const { service, db, tw } = setup({ buildApproval: vi.fn().mockResolvedValue({ unsignedXdr: 'unsigned', txHash: 'hash' }) });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId }] };
      if (sql.includes('from resq.wallets')) return { rows: [{ exists: true }] };
      if (sql.includes('from resq.campaign_disbursements')) return { rows: [{ status: 'requested', requested_by: 'operator' }] };
      if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
      return { rows: [] };
    });
    await expect(service.prepareApproval('verifier', campaignId, 'release-1', approver))
      .resolves.toMatchObject({ unsignedXdr: 'unsigned' });
    expect(tw.buildApproval).toHaveBeenCalledWith(contractId, approver);
    expect(db.query.mock.calls.some(([sql]) => sql.includes('insert into resq.custody_approval_intents'))).toBe(true);
  });

  it('Given the requester claims the verifier wallet, when preparing approval, then reject self-approval', async () => {
    const { service, db, tw } = setup({ buildApproval: vi.fn() });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId }] };
      if (sql.includes('from resq.wallets')) return { rows: [{ exists: true }] };
      if (sql.includes('from resq.campaign_disbursements')) return { rows: [{ status: 'requested', requested_by: 'operator' }] };
      return { rows: [] };
    });
    await expect(service.prepareApproval('operator', campaignId, 'release-1', approver)).rejects.toThrow('no puede aprobar');
    expect(tw.buildApproval).not.toHaveBeenCalled();
  });

  it('Given a file disguised as a photo, when uploading evidence, then reject before storage or database writes', async () => {
    const { service, db } = setup();
    await expect(service.uploadEvidence('operator', campaignId, 'Receipt', 'Proof', 'image/png', Buffer.from('not a PNG')))
      .rejects.toThrow('no corresponde');
    expect(db.query).not.toHaveBeenCalled();
  });

  it('Given an unknown release signer, when preparing, then do not request an unsigned XDR', async () => {
    const { service, tw } = setup();
    await expect(service.prepare('stranger', campaignId, 'release-1', signer)).rejects.toThrow('no está vinculada');
    expect(tw.buildRelease).not.toHaveBeenCalled();
  });

  it('Given an escrow that is only prepared, when checking balance, then no release is claimed', async () => {
    const { service } = setup();
    const result = await service.balances(campaignId);
    expect(result.disbursed).toBe('0');
  });
});
