import { afterEach, describe, expect, it, vi } from 'vitest';
import { AutoReleaseService } from './auto-release.service.js';

vi.mock('@humanitarian-platform/stellar', async (original) => ({
  ...await original<typeof import('@humanitarian-platform/stellar')>(),
  testnetSignerAddress: (secret: string) => secret === 'approver-key' ? 'G' + 'A'.repeat(55) : 'G' + 'B'.repeat(55),
  signPreparedTestnetTransaction: () => 'signed-testnet-xdr',
}));

const env = { ...process.env };
afterEach(() => { process.env = { ...env }; vi.restoreAllMocks(); });

describe('Testnet auto-release safety', () => {
  it('Given verified donations reach the goal, When the worker advances, Then approval and release are submitted in order and confirmed on-chain', async () => {
    process.env.ESCROW_AUTO_RELEASE_TESTNET = 'true';
    process.env.ESCROW_DEMO_APPROVER_ADDRESS = 'G' + 'A'.repeat(55);
    process.env.ESCROW_DEMO_RELEASE_SIGNER_ADDRESS = 'G' + 'B'.repeat(55);
    process.env.ESCROW_DEMO_DISPUTE_RESOLVER_ADDRESS = 'G' + 'C'.repeat(55);
    process.env.ESCROW_DEMO_PLATFORM_ADDRESS = 'G' + 'D'.repeat(55);
    process.env.ESCROW_DEMO_APPROVER_SECRET = 'approver-key';
    process.env.ESCROW_DEMO_RELEASE_SIGNER_SECRET = 'release-key';
    const id = '11111111-1111-4111-8111-111111111111';
    const contract = 'C' + 'A'.repeat(55);
    const approvalHash = 'a'.repeat(64);
    const releaseHash = 'b'.repeat(64);
    const state = { row: null as null | Record<string, string>, donated: '10.0000000',
      approvalConfirmed: false, releaseConfirmed: false, submitted: [] as string[] };
    const db = { query: vi.fn(async (sql: string, args?: unknown[]) => {
      if (sql.includes('select c.id from')) return { rows: [{ id }] };
      if (sql.includes('select c.id,c.organization_id')) return { rows: [{ id,
        escrow_contract_id: contract, goal_amount: '10.0000000', signer_address: 'G' + 'E'.repeat(55),
        approver_address: process.env.ESCROW_DEMO_APPROVER_ADDRESS,
        release_signer_address: process.env.ESCROW_DEMO_RELEASE_SIGNER_ADDRESS }] };
      if (sql.includes('select * from resq.testnet_auto_releases')) return { rows: state.row ? [state.row] : [] };
      if (sql.includes('as confirmed')) return { rows: [{ confirmed: state.donated }] };
      if (sql.includes('from resq.campaign_disbursements')) return { rows: [] };
      if (sql.includes('insert into resq.testnet_auto_releases')) state.row = { status: 'ready' };
      if (sql.includes("status='approval_pending'")) state.row = { status: 'approval_pending', approval_hash: approvalHash, approval_xdr: String(args?.[1]) };
      if (sql.includes("status='release_pending'")) state.row = { ...state.row, status: 'release_pending', release_hash: releaseHash, release_xdr: String(args?.[1]) };
      if (sql.includes("status='confirmed'")) state.row = { ...state.row, status: 'confirmed' };
      return { rows: [] };
    }) };
    const database = { transaction: async (fn: (client: typeof db) => Promise<unknown>) => fn(db) };
    const tw = {
      state: vi.fn(async () => ({ contractId: contract, engagementId: id, amount: 10, released: state.releaseConfirmed,
        dispute: { isDisputed: false }, trustline: { symbol: 'USDC', address: 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5' },
        roles: { receiver: 'G' + 'E'.repeat(55), approvers: [process.env.ESCROW_DEMO_APPROVER_ADDRESS], releaseSigners: [process.env.ESCROW_DEMO_RELEASE_SIGNER_ADDRESS] },
        milestones: [{ approvals: { approvalCount: state.approvalConfirmed ? 1 : 0, target: 1,
          approvedBy: state.approvalConfirmed ? [process.env.ESCROW_DEMO_APPROVER_ADDRESS] : [] } }],
      })),
      balance: vi.fn(async () => '10.0000000'),
      buildApproval: vi.fn(async () => ({ unsignedXdr: 'unsigned', txHash: approvalHash })),
      buildRelease: vi.fn(async () => ({ unsignedXdr: 'unsigned', txHash: releaseHash })),
      transactionConfirmed: vi.fn(async (hash: string) => hash === approvalHash ? state.approvalConfirmed : state.releaseConfirmed),
      submit: vi.fn(async (xdr: string) => {
        state.submitted.push(xdr);
        return { txHash: state.row?.status === 'approval_pending' ? approvalHash : releaseHash, ledger: 123 };
      }),
    };
    const worker = new AutoReleaseService(database as never, tw as never, {} as never);
    for (let step = 0; step < 3; step++) await worker.tick();
    expect(state.row?.status).toBe('approval_pending');
    expect(state.submitted).toHaveLength(1);
    expect(tw.buildRelease).not.toHaveBeenCalled();
    state.approvalConfirmed = true;
    await worker.tick();
    expect(state.row?.status).toBe('release_pending');
    await worker.tick();
    expect(state.submitted).toHaveLength(2);
    state.releaseConfirmed = true;
    await worker.tick();
    expect(state.row?.status).toBe('confirmed');
    expect(tw.buildApproval).toHaveBeenCalledTimes(1);
    expect(tw.buildRelease).toHaveBeenCalledTimes(1);
  });
  it('Given automation is disabled, When the worker starts, Then it never reads keys or calls the chain', async () => {
    delete process.env.ESCROW_AUTO_RELEASE_TESTNET;
    const transaction = vi.fn();
    const service = new AutoReleaseService({ transaction } as never, {} as never, {} as never);
    service.onModuleInit();
    await service.tick();
    expect(transaction).not.toHaveBeenCalled();
    service.onModuleDestroy();
  });

  it('Given the switch is enabled without role keys, When starting, Then startup fails closed', () => {
    process.env.ESCROW_AUTO_RELEASE_TESTNET = 'true';
    process.env.ESCROW_DEMO_APPROVER_ADDRESS = 'G' + 'A'.repeat(55);
    process.env.ESCROW_DEMO_RELEASE_SIGNER_ADDRESS = 'G' + 'B'.repeat(55);
    process.env.ESCROW_DEMO_DISPUTE_RESOLVER_ADDRESS = 'G' + 'C'.repeat(55);
    process.env.ESCROW_DEMO_PLATFORM_ADDRESS = 'G' + 'D'.repeat(55);
    delete process.env.ESCROW_DEMO_APPROVER_SECRET;
    delete process.env.ESCROW_DEMO_RELEASE_SIGNER_SECRET;
    const service = new AutoReleaseService({} as never, {} as never, {} as never);
    expect(() => service.onModuleInit()).toThrow();
  });
});
