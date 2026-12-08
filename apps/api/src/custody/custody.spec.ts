import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PoolClient } from 'pg';
import type { IdentityDatabase } from '../identity/database.js';
import { IdentityService } from '../identity/service.js';
import { CampaignsService } from '../campaigns/service.js';
import type { StoragePort } from '../storage/storage.js';
import type { PlatformFeeConfig } from './platform-fee.config.js';
import { CustodyService } from './service.js';
import { TrustlessWork, USDC_ISSUER } from './trustless-work.js';

const stellarMocks = vi.hoisted(() => ({
  verifyPreparedTestnetTransaction: vi.fn(),
}));

vi.mock('@humanitarian-platform/stellar', async () => {
  const actual = await vi.importActual('@humanitarian-platform/stellar');
  return { ...actual, ...stellarMocks };
});

const org = 'org-1', campaignId = 'campaign-1', contractId = 'contract-1';
const receiver = 'receiver-wallet', approver = 'approver-wallet', signer = 'release-wallet';
const demoRoleEnvironment = {
  ESCROW_DEMO_APPROVER_ADDRESS: 'GAXBOG32VYW4BIEHGLEOXBYA32A4LZOIJCPWYVFU2I52OPBK6VBQQHSW',
  ESCROW_DEMO_RELEASE_SIGNER_ADDRESS: 'GDRB52ZC2ZA3Z4J74VWK7LV5LCVN4KO3W3MMGKNW4U4VQOJIGLIXSR7Q',
  ESCROW_DEMO_DISPUTE_RESOLVER_ADDRESS: 'GAIGKHET5O26O4RY6YQOEE2KO67YL5HPPDT2HZ52FI6C3FT6THK35DP4',
  ESCROW_DEMO_PLATFORM_ADDRESS: 'GC4Q24YYLT6UF5X4AA2G43ZDCMDDUJB5QBRFA57OKCL5KJCPYNEPR2TD',
};
const chain = {
  contractId, engagementId: campaignId, amount: 100, released: false,
  dispute: { isDisputed: false }, trustline: { symbol: 'USDC', address: USDC_ISSUER },
  roles: { receiver, approvers: [approver], releaseSigners: [signer] },
  milestones: [{ approvals: { target: 1, approvalCount: 0, approvedBy: [] as string[] } }],
};

type Row = Record<string, unknown>;
type QueryRows = { rows: Row[] };

/**
 * Los servicios bajo test (`IdentityService`, `CampaignsService`,
 * `TrustlessWork`) tienen miembros privados: el cast `as` directo desde un
 * objeto plano no compila. Creamos la instancia del mock con
 * `Object.create(prototype)` (el brand privado queda presente) y asignamos los
 * métodos que el código bajo test usa con `vi.fn()` — así el mock queda
 * fuertemente tipado sin recurrir a `as unknown`.
 */
function makeIdentity(): IdentityService {
  const identity = Object.create(IdentityService.prototype) as IdentityService;
  identity.requireAccess = vi.fn();
  return identity;
}

function makeCampaigns(): CampaignsService {
  const campaigns = Object.create(CampaignsService.prototype) as CampaignsService;
  campaigns.updateEscrow = vi.fn();
  return campaigns;
}

function makeTw(overrides: Record<string, unknown> = {}): TrustlessWork {
  const tw = Object.create(TrustlessWork.prototype) as TrustlessWork;
  tw.state = vi.fn().mockResolvedValue(chain);
  tw.financial = vi.fn().mockResolvedValue({ totalDeposited: '100', totalReleased: '0' });
  tw.balance = vi.fn().mockResolvedValue('100.0000000');
  tw.buildRelease = vi.fn();
  tw.buildApproval = vi.fn();
  tw.buildDeploy = vi.fn();
  tw.submit = vi.fn();
  tw.transactionConfirmed = vi.fn();
  Object.assign(tw, overrides);
  return tw;
}

/** `StoragePort` es una clase abstracta sin miembros privados: el mock la
 *  implementa directamente, tipado por la propia interfaz. */
function makeStorage(): StoragePort {
  return { signObject: vi.fn(), putObject: vi.fn(), deleteObject: vi.fn() };
}

/**
 * La falsa conexión solo implementa `query` (lo único que usa `CustodyService`
 * sobre `PoolClient`). El cast a `PoolClient` es deliberado e inevitable: un
 * cliente pg completo no se puede fabricar sin conectarse a una BD real.
 */
function asPoolClient<T>(db: T): PoolClient {
  return db as unknown as PoolClient;
}

const defaultPlatformFee: PlatformFeeConfig = { basisPoints: 0 };

function setup(overrides: Record<string, unknown> = {}, platformFee: PlatformFeeConfig = defaultPlatformFee) {
  const db = { query: vi.fn(async (sql: string): Promise<QueryRows> => {
    if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId, status: 'active' }] };
    if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
    if (sql.includes('from resq.campaign_disbursements')) return { rows: [] };
    if (sql.includes('from resq.wallets')) return { rows: [] };
    if (sql.includes('from resq.campaign_evidences')) return { rows: [{ id: 'evidence-1' }] };
    return { rows: [] };
  }) };
  const database: IdentityDatabase = {
    transaction: async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => work(asPoolClient(db)),
    onModuleDestroy: vi.fn(),
  };
  const identity = makeIdentity();
  const tw = makeTw(overrides);
  const campaigns = makeCampaigns();
  const storage = makeStorage();
  return {
    service: new CustodyService(database, identity, tw, campaigns, storage, platformFee),
    db, tw, identity, campaigns, storage,
  };
}

beforeEach(() => {
  stellarMocks.verifyPreparedTestnetTransaction.mockReset();
  Object.entries(demoRoleEnvironment).forEach(([key, value]) => vi.stubEnv(key, value));
});

afterEach(() => vi.unstubAllEnvs());

describe('Custody', () => {
  it('Given auto-release Testnet roles, when preparing deployment, then configured wallets override manually supplied roles', async () => {
    vi.stubEnv('ESCROW_AUTO_RELEASE_TESTNET', 'true');
    const { service, db, tw } = setup();
    const built = { unsignedXdr: 'prepared', txHash: 'a'.repeat(64), contractId };
    vi.mocked(tw.buildDeploy).mockResolvedValue(built);
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org,
        goal_amount: '100.0000000', name: 'Supplies', emergency_description: 'Delivery', status: 'draft' }] };
      if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
      return { rows: [] };
    });

    await expect(service.prepareDeploy('operator', campaignId, {
      signer: receiver, admin: 'admin', approver: 'manual-approver',
      releaseSigner: 'manual-release', disputeResolver: 'manual-resolver', platform: 'manual-platform',
      autoReleaseTestnet: true,
    })).resolves.toEqual(built);

    expect(tw.buildDeploy).toHaveBeenCalledWith(expect.objectContaining({
      roles: {
        admin: 'admin', serviceProviders: [receiver], receiver,
        approvers: [demoRoleEnvironment.ESCROW_DEMO_APPROVER_ADDRESS],
        releaseSigners: [demoRoleEnvironment.ESCROW_DEMO_RELEASE_SIGNER_ADDRESS],
        disputeResolvers: [demoRoleEnvironment.ESCROW_DEMO_DISPUTE_RESOLVER_ADDRESS],
        platform: demoRoleEnvironment.ESCROW_DEMO_PLATFORM_ADDRESS,
      },
    }));
  });

  it('Given a user without the designated wallet, when preparing a deployment, then no TW transaction is built', async () => {
    const { service, db, tw } = setup();
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org,
        goal_amount: '100.0000000', name: 'Supplies', emergency_description: 'Delivery', status: 'draft' }] };
      return { rows: [] };
    });
    await expect(service.prepareDeploy('operator', campaignId, {
      signer: receiver, admin: 'admin', approver, releaseSigner: signer, disputeResolver: 'resolver', platform: 'platform',
    })).rejects.toThrow('billetera designada');
    expect(tw.buildDeploy).not.toHaveBeenCalled();
  });

  it('Given an existing deployment intent, when signing is cancelled, then return the same prepared transaction', async () => {
    const { service, db, tw } = setup();
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org,
        goal_amount: '100.0000000', name: 'Supplies', emergency_description: 'Delivery', status: 'draft' }] };
      if (sql.includes('from resq.designations')) return { rows: [{ exists: true }] };
      if (sql.includes('from resq.campaign_escrow_deployments')) return { rows: [{ signer_address: receiver,
        unsigned_xdr: 'original', prepared_hash: 'hash', contract_id: contractId, tx_hash: null }] };
      return { rows: [] };
    });
    await expect(service.prepareDeploy('operator', campaignId, {
      signer: receiver, admin: 'admin', approver, releaseSigner: signer, disputeResolver: 'resolver', platform: 'platform',
    })).resolves.toMatchObject({ unsignedXdr: 'original', contractId });
    expect(tw.buildDeploy).not.toHaveBeenCalled();
  });

  it('Given a signed transaction different from the prepared deployment, when submitting, then do not relay it', async () => {
    const submit = vi.fn();
    const { service, db } = setup({ submit });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ organization_id: org }] };
      if (sql.includes('from resq.campaign_escrow_deployments')) return { rows: [{ signer_address: receiver,
        unsigned_xdr: 'prepared', prepared_hash: 'a'.repeat(64), tx_hash: null }] };
      if (sql.includes('from resq.wallets')) return { rows: [{ exists: true }] };
      return { rows: [] };
    });
    await expect(service.submitDeploy('operator', campaignId, 'arbitrary XDR')).rejects.toThrow('firma no corresponde');
    expect(submit).not.toHaveBeenCalled();
  });

  it('Given a deployment not confirmed by Stellar, when reconciling, then do not link a donation destination', async () => {
    const { service, db, campaigns } = setup({ transactionConfirmed: vi.fn().mockResolvedValue(false) });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ organization_id: org, goal_amount: '100', escrow_contract_id: null }] };
      if (sql.includes('from resq.campaign_escrow_deployments')) return { rows: [{
        tx_hash: 'a'.repeat(64), contract_id: contractId, signer_address: receiver,
      }] };
      return { rows: [] };
    });
    await expect(service.reconcileDeploy('operator', campaignId)).rejects.toThrow('aún no está confirmada');
    expect(campaigns.updateEscrow).not.toHaveBeenCalled();
  });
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

  it('Given a draft campaign with a designated wallet, when preparing a deployment, then it builds and records it', async () => {
    const { service, db, tw } = setup({
      buildDeploy: vi.fn().mockResolvedValue({
        unsignedXdr: 'x'.repeat(120), txHash: 'a'.repeat(64), contractId,
      }),
    });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org,
        goal_amount: '100.0000000', name: 'Supplies', emergency_description: 'Delivery', status: 'draft' }] };
      if (sql.includes('from resq.designations d')) return { rows: [{ '?column?': 1 }] };
      if (sql.includes('from resq.campaign_escrow_deployments')) return { rows: [] };
      return { rows: [] };
    });
    const result = await service.prepareDeploy('operator', campaignId, {
      signer: receiver, admin: 'admin', approver, releaseSigner: signer, disputeResolver: 'resolver', platform: 'platform',
    });
    expect(result.contractId).toBe(contractId);
    expect(tw.buildDeploy).toHaveBeenCalledOnce();
    expect(db.query.mock.calls.some(([sql]) => sql.includes('insert into resq.campaign_escrow_deployments'))).toBe(true);
  });

  it('Given a platform fee of 150 bps, when preparing a deployment, then it passes the computed fee to Trustless Work', async () => {
    const buildDeploy = vi.fn().mockResolvedValue({
      unsignedXdr: 'x'.repeat(120), txHash: 'a'.repeat(64), contractId,
    });
    const { service, db, tw } = setup({ buildDeploy }, { basisPoints: 150 });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org,
        goal_amount: '100.0000000', name: 'Supplies', emergency_description: 'Delivery', status: 'draft' }] };
      if (sql.includes('from resq.designations d')) return { rows: [{ '?column?': 1 }] };
      if (sql.includes('from resq.campaign_escrow_deployments')) return { rows: [] };
      return { rows: [] };
    });
    const deployed = await service.prepareDeploy('operator', campaignId, {
      signer: receiver, admin: 'admin', approver, releaseSigner: signer, disputeResolver: 'resolver', platform: 'platform',
    });
    const payload = buildDeploy.mock.calls[0][0] as { platformFee?: number };
    // 100 USDC at 150 bps = 1.5 USDC.
    expect(payload.platformFee).toBe(1.5);
    expect(deployed.contractId).toBe(contractId);
    expect(tw.buildDeploy).toHaveBeenCalledOnce();
  });

  it('Given a platform fee of 0 bps by default, when preparing a deployment, then it passes a zero fee', async () => {
    const buildDeploy = vi.fn().mockResolvedValue({
      unsignedXdr: 'x'.repeat(120), txHash: 'a'.repeat(64), contractId,
    });
    const { service, db, tw } = setup({ buildDeploy });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org,
        goal_amount: '100.0000000', name: 'Supplies', emergency_description: 'Delivery', status: 'draft' }] };
      if (sql.includes('from resq.designations d')) return { rows: [{ '?column?': 1 }] };
      if (sql.includes('from resq.campaign_escrow_deployments')) return { rows: [] };
      return { rows: [] };
    });
    await service.prepareDeploy('operator', campaignId, {
      signer: receiver, admin: 'admin', approver, releaseSigner: signer, disputeResolver: 'resolver', platform: 'platform',
    });
    const payload = buildDeploy.mock.calls[0][0] as { platformFee?: number };
    expect(payload.platformFee).toBe(0);
    expect(tw.buildDeploy).toHaveBeenCalledOnce();
  });

  it('Given a campaign-level fee override, when preparing a deployment, then it overrides the global default', async () => {
    const buildDeploy = vi.fn().mockResolvedValue({
      unsignedXdr: 'x'.repeat(120), txHash: 'a'.repeat(64), contractId,
    });
    // Global default is 0; the campaign overrides with 150 bps.
    const { service, db, tw } = setup({ buildDeploy });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org,
        goal_amount: '100.0000000', name: 'Supplies', emergency_description: 'Delivery', status: 'draft',
        platform_fee_bps: 150 }] };
      if (sql.includes('from resq.designations d')) return { rows: [{ '?column?': 1 }] };
      if (sql.includes('from resq.campaign_escrow_deployments')) return { rows: [] };
      return { rows: [] };
    });
    await service.prepareDeploy('operator', campaignId, {
      signer: receiver, admin: 'admin', approver, releaseSigner: signer, disputeResolver: 'resolver', platform: 'platform',
    });
    const payload = buildDeploy.mock.calls[0][0] as { platformFee?: number };
    // 100 USDC at 150 bps = 1.5 USDC, despite a 0 global default.
    expect(payload.platformFee).toBe(1.5);
    expect(tw.buildDeploy).toHaveBeenCalledOnce();
  });

  it('Given a signer wallet for a valid prepared deployment, when submitting, then it reconciles to ready', async () => {
    stellarMocks.verifyPreparedTestnetTransaction.mockReturnValue(true);
    const hash = 'a'.repeat(64);
    const { service, db, campaigns } = setup({
      submit: vi.fn().mockResolvedValue({ txHash: hash, ledger: 5 }),
      transactionConfirmed: vi.fn().mockResolvedValue(true),
    });
    let deployReads = 0;
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ organization_id: org,
        escrow_contract_id: contractId, goal_amount: '100' }] };
      if (sql.includes('from resq.campaign_escrow_deployments')) {
        deployReads += 1;
        const txHash = deployReads > 1 ? hash : null;
        return { rows: [{
          signer_address: receiver, approver_address: approver, release_signer_address: signer,
          unsigned_xdr: 'prepared', prepared_hash: hash, contract_id: contractId, tx_hash: txHash, ledger: 5,
        }] };
      }
      if (sql.includes('from resq.wallets')) return { rows: [{ '?column?': 1 }] };
      return { rows: [] };
    });
    const result = await service.submitDeploy('operator', campaignId, 'signed-xdr');
    expect(result).toMatchObject({ status: 'ready', contractId });
    expect(campaigns.updateEscrow).toHaveBeenCalledWith('operator', campaignId, 'ready', contractId, true);
  });

  it('Given all custody conditions hold, when requesting a release, then it records the disbursement', async () => {
    const { service, db } = setup({ balance: vi.fn().mockResolvedValue('100.0000000') });
    const result = await service.request('operator', campaignId, 'Documented delivery', ['evidence-1']);
    expect(result).toMatchObject({ status: 'requested', receiver });
    expect(db.query.mock.calls.some(([sql]) => sql.includes('insert into resq.campaign_disbursements'))).toBe(true);
  });

  it('Given a valid signed approval, when submitting approval, then it records it as submitted', async () => {
    stellarMocks.verifyPreparedTestnetTransaction.mockReturnValue(true);
    const hash = 'a'.repeat(64);
    const { service, db, tw } = setup({
      submit: vi.fn().mockResolvedValue({ txHash: hash, ledger: 7 }),
    });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId }] };
      if (sql.includes('from resq.wallets')) return { rows: [{ '?column?': 1 }] };
      if (sql.includes('from resq.custody_approval_intents i') && sql.includes('join resq.campaign_disbursements')) {
        return { rows: [{ approver_address: approver, unsigned_xdr: 'prepared', prepared_hash: hash,
          tx_hash: null, status: 'requested', requested_by: 'operator' }] };
      }
      return { rows: [] };
    });
    const result = await service.submitApproval('verifier', campaignId, 'release-1', 'signed-xdr');
    expect(result).toMatchObject({ id: 'release-1', status: 'submitted', ledger: 7 });
    expect(tw.submit).toHaveBeenCalledWith('signed-xdr');
  });

  const supplierWallet = 'supplier-wallet';
  const supplierOrgRow = { name: 'Farmacia San José', kind: 'supplier', status: 'verified' };

  it('Given an approved supplier with a designated wallet, when requesting a release earmarked to it, then it records the supplier as recipient', async () => {
    const { service, db } = setup({ balance: vi.fn().mockResolvedValue('100.0000000') });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId, status: 'active' }] };
      if (sql.includes('from resq.campaign_evidences')) return { rows: [{ id: 'evidence-1' }] };
      if (sql.includes('select name,kind,status from resq.organizations where id=$1')) return { rows: [supplierOrgRow] };
      if (sql.includes('from resq.designations d') && !sql.includes('o.status')) return { rows: [{ address: supplierWallet }] };
      if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
      return { rows: [] };
    });
    const result = await service.request('operator', campaignId, 'Documented delivery by verified supplier', ['evidence-1'], 'supplier-org');
    expect(result).toMatchObject({ status: 'requested', recipientLabel: 'Farmacia San José', recipientOrgId: 'supplier-org', recipientWallet: supplierWallet });
    expect(db.query.mock.calls.some(([sql]) => sql.includes('insert into resq.campaign_disbursements') && sql.includes('recipient_org_id'))).toBe(true);
  });

  it('Given a supplier without a designated wallet, when requesting a release earmarked to it, then it rejects', async () => {
    const db = { query: vi.fn(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId, status: 'active' }] };
      if (sql.includes('from resq.campaign_evidences')) return { rows: [{ id: 'evidence-1' }] };
      if (sql.includes('select name,kind,status from resq.organizations where id=$1')) return { rows: [supplierOrgRow] };
      if (sql.includes('from resq.designations d') && !sql.includes('o.status')) return { rows: [] };
      if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
      return { rows: [] };
    }) };
    const database: IdentityDatabase = {
      transaction: async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => work(asPoolClient(db)),
      onModuleDestroy: vi.fn(),
    };
    const identity = makeIdentity();
    const tw = makeTw({ state: vi.fn().mockResolvedValue(chain), balance: vi.fn().mockResolvedValue('100.0000000') });
    const campaigns = makeCampaigns();
    const storage = makeStorage();
    const svc = new CustodyService(database, identity, tw, campaigns, storage, defaultPlatformFee);
    await expect(svc.request('operator', campaignId, 'Documented delivery by verified supplier', ['evidence-1'], 'supplier-org'))
      .rejects.toThrow('billetera designada');
  });

  it('Given an unverified organization passed as supplier, when requesting, then it rejects', async () => {
    const { service, db } = setup({ balance: vi.fn().mockResolvedValue('100.0000000') });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('select name,kind,status from resq.organizations where id=$1')) return { rows: [{ ...supplierOrgRow, status: 'pending' }] };
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId, status: 'active' }] };
      if (sql.includes('from resq.campaign_evidences')) return { rows: [{ id: 'evidence-1' }] };
      if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
      return { rows: [] };
    });
    await expect(service.request('operator', campaignId, 'Documented delivery by verified supplier', ['evidence-1'], 'supplier-org'))
      .rejects.toThrow('debe estar verificado');
  });

  it('Given an approved supplier earmark and a linked reviewer, when preparing release, then it proceeds', async () => {
    const { service, db, tw } = setup({
      state: vi.fn().mockResolvedValue({ ...chain, milestones: [{ approvals: { target: 1, approvalCount: 1, approvedBy: [approver] } }] }),
      buildRelease: vi.fn().mockResolvedValue({ unsignedXdr: 'unsigned', txHash: 'hash' }),
    });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId }] };
      if (sql.includes('from resq.campaign_disbursements')) return { rows: [{ status: 'approved', reviewed_by: 'reviewer-user', requested_by: 'operator', recipient_label: 'Farmacia San José', recipient_org_id: 'supplier-org', recipient_wallet: supplierWallet }] };
      if (sql.includes('select name,kind,status from resq.organizations where id=$1')) return { rows: [supplierOrgRow] };
      if (sql.includes('from resq.designations d') && !sql.includes('o.status')) return { rows: [{ address: supplierWallet }] };
      if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
      if (sql.includes('address=any')) return { rows: [{ exists: true }] };
      if (sql.includes('from resq.wallets')) return { rows: [{ exists: true }] };
      return { rows: [] };
    });
    const result = await service.prepare('signer-user', campaignId, 'release-1', signer);
    expect(result.unsignedXdr).toBe('unsigned');
    expect(tw.buildRelease).toHaveBeenCalledWith(contractId, signer);
  });

  it('Given a supplier earmark whose wallet changed, when preparing release, then it rejects', async () => {
    const { service, db } = setup({
      state: vi.fn().mockResolvedValue({ ...chain, milestones: [{ approvals: { target: 1, approvalCount: 1, approvedBy: [approver] } }] }),
    });
    db.query.mockImplementation(async (sql: string) => {
      if (sql.includes('from resq.campaigns')) return { rows: [{ id: campaignId, organization_id: org, escrow_contract_id: contractId }] };
      if (sql.includes('from resq.campaign_disbursements')) return { rows: [{ status: 'approved', reviewed_by: 'reviewer-user', requested_by: 'operator', recipient_label: 'Farmacia San José', recipient_org_id: 'supplier-org', recipient_wallet: 'recorded-wallet' }] };
      if (sql.includes('select name,kind,status from resq.organizations where id=$1')) return { rows: [supplierOrgRow] };
      if (sql.includes('from resq.designations d') && !sql.includes('o.status')) return { rows: [{ address: supplierWallet }] };
      if (sql.includes('from resq.designations')) return { rows: [{ address: receiver }] };
      if (sql.includes('address=any')) return { rows: [{ exists: true }] };
      if (sql.includes('from resq.wallets')) return { rows: [{ exists: true }] };
      return { rows: [] };
    });
    await expect(service.prepare('signer-user', campaignId, 'release-1', signer)).rejects.toThrow('ya no coincide');
  });
});
