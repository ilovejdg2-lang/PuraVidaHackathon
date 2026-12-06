import { beforeEach, describe, expect, it, vi } from 'vitest';

const stellarMocks = vi.hoisted(() => ({
  donationBalance: vi.fn(),
  preflightTestnetDeposit: vi.fn(),
  inspectDepositEnvelope: vi.fn(),
  verifyTestnetDeposit: vi.fn(),
}));

vi.mock('@humanitarian-platform/stellar', async () => {
  const actual = await vi.importActual('@humanitarian-platform/stellar');
  return { ...actual, ...stellarMocks };
});

import { DonationsService } from './service.js';
import { DonationsRepository } from './repository.js';
import { TrustlessWork } from '../custody/trustless-work.js';
import type { CampaignContribution, DonationsTx } from './repository.js';

const USER = 'user-1';
const WALLET_ID = 'wallet-1';
const WALLET_ADDR = 'G' + 'A'.repeat(55);
const CAMPAIGN = 'campaign-1';
const CONTRACT = 'C' + 'B'.repeat(55);
const HASH = 'b'.repeat(64);
const INNER_HASH = 'inner-hash';

const target = {
  name: 'Emergency supplies',
  organization_name: 'ResQ NGO',
  status: 'active' as const,
  escrow_status: 'ready' as const,
  escrow_contract_id: CONTRACT,
  organization_status: 'verified',
};

const readyBalance = {
  status: 'ready' as const,
  usdcAvailable: '100.0000000',
  xlm: '10.0000000',
  address: WALLET_ADDR,
  network: 'testnet',
  assetCode: 'USDC',
  issuer: 'I',
};

const contribution: CampaignContribution = {
  id: 'd-1',
  campaign_id: CAMPAIGN,
  wallet_id: WALLET_ID,
  amount: '50.0000000',
  escrow_contract_id: CONTRACT,
  status: 'pending',
  tx_hash: null,
  unsigned_xdr: 'x'.repeat(120),
  inner_hash: INNER_HASH,
};

const attempt = {
  id: 'd-1',
  campaignId: CAMPAIGN,
  campaign: 'Emergency supplies',
  organization: 'ResQ NGO',
  contractId: CONTRACT,
  address: WALLET_ADDR,
  amount: '50.0000000',
  status: 'pending' as const,
  hash: HASH,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  confirmedAt: null as Date | null,
  ledger: null as string | null,
};

function makeTx(overrides: Partial<Record<keyof DonationsTx, unknown>> = {}) {
  const tx: Record<string, unknown> = {};
  const defaults: Record<string, unknown> = {
    isProfileActive: true,
    getWalletByAddress: { id: WALLET_ID, address: WALLET_ADDR },
    getWalletById: { id: WALLET_ID, address: WALLET_ADDR },
    getTarget: target,
    takeAdvisoryLock: undefined,
    findContributionByKey: null,
    insertContribution: contribution,
    findContributionById: null,
    attachHash: undefined,
    listHistory: [],
    sumConfirmed: '0',
    loadAttempt: null,
    markVerified: undefined,
    markPendingFailure: undefined,
    reloadAttempt: null,
  };
  for (const [key, value] of Object.entries(defaults)) {
    tx[key] = vi.fn().mockResolvedValue(value);
  }
  for (const [key, value] of Object.entries(overrides)) {
    tx[key] = typeof value === 'function' ? value : vi.fn().mockResolvedValue(value);
  }
  return tx as unknown as DonationsTx;
}

function setup(txOverrides: Partial<Record<keyof DonationsTx, unknown>> = {}, opts: { listPending?: unknown[] } = {}) {
  const tx = makeTx(txOverrides);
  const repo = {
    transaction: vi.fn(async (work: (inner: DonationsTx) => Promise<unknown>) => work(tx)),
    listPending: vi.fn().mockResolvedValue(opts.listPending ?? []),
  } as unknown as DonationsRepository;
  const tw = {
    prepareFund: vi.fn().mockResolvedValue({ unsignedXdr: 'x'.repeat(120) }),
    relay: vi.fn().mockResolvedValue(true),
  } as unknown as TrustlessWork;
  const service = new DonationsService(repo, tw);
  return { service, repo, tw, tx };
}

beforeEach(() => {
  stellarMocks.donationBalance.mockReset();
  stellarMocks.preflightTestnetDeposit.mockReset();
  stellarMocks.inspectDepositEnvelope.mockReset();
  stellarMocks.verifyTestnetDeposit.mockReset();
});

describe('DonationsService.preview', () => {
  it('Given an active profile with a verified wallet and target, when previewing, then it returns repayment envelope', async () => {
    stellarMocks.donationBalance.mockResolvedValue(readyBalance as never);
    const { service } = setup();
    const result = await service.preview(USER, CAMPAIGN, WALLET_ADDR);
    expect(result).toMatchObject({
      walletId: WALLET_ID,
      name: 'Emergency supplies',
      organization: 'ResQ NGO',
      contractId: CONTRACT,
      status: 'ready',
    });
  });

  it('Given an inactive profile, when previewing, then it forbids the call', async () => {
    const { service } = setup({ isProfileActive: false });
    await expect(service.preview(USER, CAMPAIGN, WALLET_ADDR)).rejects.toThrow('Perfil inactivo');
  });

  it('Given an unverified wallet, when previewing, then the wallet is not found', async () => {
    const { service } = setup({ getWalletByAddress: null });
    await expect(service.preview(USER, CAMPAIGN, WALLET_ADDR)).rejects.toThrow('Verificá esta billetera');
  });

  it('Given an unverified organization, when previewing, then the campaign is rejected as a target', async () => {
    const { service } = setup({ getTarget: { ...target, organization_status: 'pending' } });
    await expect(service.preview(USER, CAMPAIGN, WALLET_ADDR)).rejects.toThrow('sin escrow autorizado');
  });

  it('Given Stellar is unavailable, when previewing, then it surfaces the balance status', async () => {
    stellarMocks.donationBalance.mockResolvedValue({ status: 'unavailable' } as never);
    const { service } = setup();
    const result = await service.preview(USER, CAMPAIGN, WALLET_ADDR);
    expect(result.status).toBe('unavailable');
  });
});

describe('DonationsService.prepare', () => {
  it('Given a fresh contribution, when preparing, then it inserts the contribution and returns the prepared transaction', async () => {
    stellarMocks.donationBalance.mockResolvedValue(readyBalance as never);
    stellarMocks.preflightTestnetDeposit.mockResolvedValue({ innerHash: INNER_HASH } as never);
    const { service, tx } = setup();
    const result = await service.prepare(USER, { campaignId: CAMPAIGN, walletId: WALLET_ID, amount: '50' }, 'key-1');
    expect(result.status).toBe('pending');
    expect(result.contractId).toBe(CONTRACT);
    expect(tx.insertContribution).toHaveBeenCalledOnce();
    expect(tx.takeAdvisoryLock).toHaveBeenCalledWith(USER + 'key-1');
  });

  it('Given the same idempotency key for the same intent, when preparing again, then it returns the existing contribution', async () => {
    const { service, tx } = setup({ findContributionByKey: { ...contribution, tx_hash: HASH } });
    const result = await service.prepare(USER, { campaignId: CAMPAIGN, walletId: WALLET_ID, amount: '50' }, 'key-1');
    expect(result.id).toBe('d-1');
    expect(result.hash).toBe(HASH);
    expect(tx.insertContribution).not.toHaveBeenCalled();
  });

  it('Given the same key but a different intent, when preparing, then it conflicts', async () => {
    const { service } = setup({ findContributionByKey: { ...contribution, amount: '99.0000000' } });
    await expect(service.prepare(USER, { campaignId: CAMPAIGN, walletId: WALLET_ID, amount: '50' }, 'key-1'))
      .rejects.toThrow('ya corresponde a otro intento');
  });

  it('Given insufficient USDC, when preparing, then it is unprocessable', async () => {
    stellarMocks.donationBalance.mockResolvedValue({ ...readyBalance, usdcAvailable: '10.0000000' } as never);
    const { service } = setup();
    await expect(service.prepare(USER, { campaignId: CAMPAIGN, walletId: WALLET_ID, amount: '50' }, 'key-1'))
      .rejects.toThrow('insuficiente');
  });

  it('Given Stellar unavailable during prepare, when preparing, then the service is unavailable', async () => {
    stellarMocks.donationBalance.mockResolvedValue({ status: 'unavailable' } as never);
    const { service } = setup();
    await expect(service.prepare(USER, { campaignId: CAMPAIGN, walletId: WALLET_ID, amount: '50' }, 'key-1'))
      .rejects.toThrow('Stellar no respondió');
  });

  it('Given Trustless Work fails to prepare the deposit, when preparing, then it is a bad gateway', async () => {
    stellarMocks.donationBalance.mockResolvedValue(readyBalance as never);
    const { service, tw } = setup();
    vi.mocked(tw.prepareFund).mockRejectedValue(new Error('upstream'));
    await expect(service.prepare(USER, { campaignId: CAMPAIGN, walletId: WALLET_ID, amount: '50' }, 'key-1'))
      .rejects.toThrow('Trustless Work no pudo preparar');
  });

  it('Given an XDR that does not match the intended deposit, when preparing, then it is a bad gateway', async () => {
    stellarMocks.donationBalance.mockResolvedValue(readyBalance as never);
    stellarMocks.preflightTestnetDeposit.mockRejectedValue(new Error('mismatch'));
    const { service } = setup();
    await expect(service.prepare(USER, { campaignId: CAMPAIGN, walletId: WALLET_ID, amount: '50' }, 'key-1'))
      .rejects.toThrow('no corresponde al depósito');
  });

  it('Given a wallet that is not verified, when preparing, then it is not found', async () => {
    const { service } = setup({ getWalletById: null });
    await expect(service.prepare(USER, { campaignId: CAMPAIGN, walletId: WALLET_ID, amount: '50' }, 'key-1'))
      .rejects.toThrow('no encontrada');
  });
});

describe('DonationsService.submit', () => {
  const matchingInspect = () => stellarMocks.inspectDepositEnvelope.mockImplementation(() => ({ innerHash: INNER_HASH, hash: HASH }));

  it('Given a pending contribution with a matching signature, when submitting, then it relays the signed XDR', async () => {
    matchingInspect();
    const { service, tw, tx } = setup({ findContributionById: { ...contribution, status: 'pending', tx_hash: null } });
    const result = await service.submit(USER, { donationId: 'd-1' }, 'signed-xdr');
    expect(result).toMatchObject({ id: 'd-1', hash: HASH, relayAccepted: true });
    expect(tw.relay).toHaveBeenCalledWith('signed-xdr');
    expect(tx.attachHash).toHaveBeenCalledWith('d-1', HASH);
  });

  it('Given a contribution that is not found, when submitting, then it is not found', async () => {
    const { service, tw } = setup();
    await expect(service.submit(USER, { donationId: 'missing' }, 'signed-xdr')).rejects.toThrow('no encontrado');
    expect(tw.relay).not.toHaveBeenCalled();
  });

  it('Given a signed XDR that does not match the deposit, when submitting, then it is a bad request', async () => {
    stellarMocks.inspectDepositEnvelope.mockImplementation(() => {
      throw new Error('bad envelope');
    });
    const { service, tw } = setup({ findContributionById: contribution });
    await expect(service.submit(USER, { donationId: 'd-1' }, 'bad-xdr')).rejects.toThrow('no corresponde al depósito');
    expect(tw.relay).not.toHaveBeenCalled();
  });

  it('Given a conflicting inner hash, when submitting, then it conflicts', async () => {
    stellarMocks.inspectDepositEnvelope.mockImplementation(() => ({ innerHash: 'other', hash: HASH }));
    const { service, tw } = setup({ findContributionById: contribution });
    await expect(service.submit(USER, { donationId: 'd-1' }, 'signed-xdr')).rejects.toThrow('no coincide');
    expect(tw.relay).not.toHaveBeenCalled();
  });

  it('Given a concurrent attach under a unique constraint, when submitting, then it conflicts', async () => {
    matchingInspect();
    const { service, tw } = setup({
      findContributionById: contribution,
      attachHash: async () => {
        throw Object.assign(new Error('dup'), { code: '23505' });
      },
    });
    await expect(service.submit(USER, { donationId: 'd-1' }, 'signed-xdr')).rejects.toThrow('ya pertenece a otro intento');
    expect(tw.relay).not.toHaveBeenCalled();
  });

  it('Given an already-confirmed contribution, when submitting again, then it does not relay', async () => {
    matchingInspect();
    const { service, tw } = setup({
      findContributionById: { ...contribution, status: 'confirmed', tx_hash: HASH },
    });
    const result = await service.submit(USER, { donationId: 'd-1' }, 'signed-xdr');
    expect(result).toMatchObject({ id: 'd-1', hash: HASH, relayAccepted: null });
    expect(tw.relay).not.toHaveBeenCalled();
  });
});

describe('DonationsService.balance / history / receipt', () => {
  it('Given a verified wallet, when reading balance, then it returns the on-chain balance', async () => {
    stellarMocks.donationBalance.mockResolvedValue(readyBalance as never);
    const { service } = setup({ getWalletById: { id: WALLET_ID, address: WALLET_ADDR } });
    const result = await service.balance(USER, WALLET_ID);
    expect(result).toMatchObject({ status: 'ready', usdcAvailable: '100.0000000' });
  });

  it('Given an unknown wallet, when reading balance, then it is not found', async () => {
    const { service } = setup({ getWalletById: null });
    await expect(service.balance(USER, WALLET_ID)).rejects.toThrow('no encontrada');
  });

  it('Given a history page of 21 items, when reading history, then it returns 20 with a next cursor', async () => {
    const items = Array.from({ length: 21 }, (_, i) => ({
      ...attempt,
      id: `d-${i}`,
      status: (['pending', 'confirmed'] as const)[i % 2],
    }));
    const { service } = setup({ listHistory: items, sumConfirmed: '50.0000000' });
    const page = await service.history(USER);
    expect(page.items).toHaveLength(20);
    expect(page.nextCursor).toBe('d-19');
    expect(page.totalConfirmed).toBe('50');
  });

  it('Given an attempt with no ledger, when reading receipt, then it is not available', async () => {
    const { service } = setup({ loadAttempt: { ...attempt, ledger: null } });
    await expect(service.receipt(USER, 'd-1')).rejects.toThrow('Comprobante no disponible');
  });

  it('Given an attempt with a ledger, when reading receipt, then it presents the attempt', async () => {
    const { service } = setup({ loadAttempt: { ...attempt, ledger: '1234' } });
    const receipt = await service.receipt(USER, 'd-1');
    expect(receipt).toMatchObject({ id: 'd-1', status: 'pending', ledger: '1234' });
  });
});

describe('DonationsService.reconcile / verify', () => {
  it('Given a pending donation with a confirmed proof, when reconciling, then it marks it verified', async () => {
    stellarMocks.verifyTestnetDeposit.mockResolvedValue({
      status: 'confirmed', confirmedAt: '2026-01-02T00:00:00Z', ledger: 42, eventIndex: 3,
    } as never);
    const { service, tx } = setup({ loadAttempt: attempt, reloadAttempt: { ...attempt, status: 'confirmed', ledger: '42' } });
    const result = await service.reconcile(USER, CAMPAIGN, 'd-1');
    expect(result.status).toBe('confirmed');
    expect(tx.markVerified).toHaveBeenCalledWith('d-1', HASH, '2026-01-02T00:00:00Z', 42, 3);
  });

  it('Given a pending donation whose campaign differs, when reconciling, then it is not found', async () => {
    const { service } = setup({ loadAttempt: attempt });
    await expect(service.reconcile(USER, 'other-campaign', 'd-1')).rejects.toThrow('no encontrado');
  });

  it('Given a failed proof, when reconciling, then it marks a pending failure', async () => {
    stellarMocks.verifyTestnetDeposit.mockResolvedValue({ status: 'failed' } as never);
    const { service, tx } = setup({ loadAttempt: attempt, reloadAttempt: attempt });
    const result = await service.reconcile(USER, CAMPAIGN, 'd-1');
    expect(tx.markPendingFailure).toHaveBeenCalledWith('d-1', HASH, true);
    expect(result.status).toBe('pending');
  });

  it('Given an unmatched proof, when reconciling, then it flags a manual review', async () => {
    stellarMocks.verifyTestnetDeposit.mockResolvedValue({ status: 'unmatched' } as never);
    const { service, tx } = setup({ loadAttempt: attempt, reloadAttempt: attempt });
    await service.reconcile(USER, CAMPAIGN, 'd-1');
    expect(tx.markPendingFailure).toHaveBeenCalledWith('d-1', HASH, false);
  });
});
