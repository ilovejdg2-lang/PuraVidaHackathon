import { describe, expect, it, vi } from 'vitest';
import { EscrowService } from './service.js';
import { TrustlessWork } from '../custody/trustless-work.js';

// Valid testnet-style Stellar addresses (G + 55 chars from [A-Z2-7]).
const SIGNER = 'G' + 'A'.repeat(55);
const ADMIN = 'G' + 'B'.repeat(55);
const APPROVER = 'G' + 'C'.repeat(55);
const RELEASE = 'G' + 'D'.repeat(55);
const RESOLVER = 'G' + 'E'.repeat(55);
const PLATFORM = 'G' + 'F'.repeat(55);

const deployInput = {
  campaignId: 'campaign-1',
  title: 'Emergency supplies',
  description: 'Documented delivery',
  amount: '100',
  signer: SIGNER,
  admin: ADMIN,
  approver: APPROVER,
  releaseSigner: RELEASE,
  disputeResolver: RESOLVER,
  platform: PLATFORM,
};

function setup(overrides: Record<string, unknown> = {}) {
  const tw = {
    existsCampaign: vi.fn().mockResolvedValue(false),
    buildDeploy: vi.fn().mockResolvedValue({
      unsignedXdr: 'x'.repeat(120),
      txHash: 'a'.repeat(64),
      contractId: 'C' + 'B'.repeat(55),
    }),
    prepareFund: vi.fn().mockResolvedValue({ unsignedXdr: 'y'.repeat(120) }),
    submit: vi.fn().mockResolvedValue({ txHash: 'a'.repeat(64), ledger: 1 }),
  };
  Object.assign(tw, overrides);
  return { service: new EscrowService(tw as unknown as TrustlessWork), tw };
}

describe('EscrowService', () => {
  it('Given a valid deploy request without an existing escrow, when deploying, then it builds the deploy payload', async () => {
    const { service, tw } = setup();
    const result = await service.deploy(deployInput) as { unsignedXdr: string };
    expect(result.unsignedXdr).toHaveLength(120);
    expect(tw.buildDeploy).toHaveBeenCalledOnce();
    const [payload] = tw.buildDeploy.mock.calls[0] as [unknown];
    expect((payload as { roles: { receiver: string } }).roles.receiver).toBe(SIGNER);
  });

  it('Given an escrow that already exists, when deploying, then it rejects with a conflict', async () => {
    const { service, tw } = setup({ existsCampaign: vi.fn().mockResolvedValue(true) });
    await expect(service.deploy(deployInput)).rejects.toThrow('Ya existe un escrow');
    expect(tw.buildDeploy).not.toHaveBeenCalled();
  });

  it('Given a deploy where the admin duplicates another role, when deploying, then it is a bad request', async () => {
    const { service, tw } = setup();
    // admin === signer violates the role-independence rule in deployPayload.
    await expect(
      service.deploy({ ...deployInput, admin: SIGNER }),
    ).rejects.toThrow('administrador');
    expect(tw.existsCampaign).not.toHaveBeenCalled();
    expect(tw.buildDeploy).not.toHaveBeenCalled();
  });

  it('Given a valid fund request, when funding, then it asks Trustless Work to prepare the deposit', async () => {
    const { service, tw } = setup();
    const result = await service.fund({
      contractId: 'C' + 'B'.repeat(55),
      signer: SIGNER,
      amount: '50',
    }) as { unsignedXdr: string };
    expect(result.unsignedXdr).toHaveLength(120);
    expect(tw.prepareFund).toHaveBeenCalledOnce();
  });

  it('Given an invalid fund amount, when funding, then it is a bad request', async () => {
    const { service, tw } = setup();
    await expect(
      service.fund({ contractId: 'C' + 'B'.repeat(55), signer: SIGNER, amount: 'not-a-number' }),
    ).rejects.toThrow('decimal positivo');
    expect(tw.prepareFund).not.toHaveBeenCalled();
  });

  it('Given a signed XDR, when sending a transaction, then it relays it via Trustless Work', async () => {
    const { service, tw } = setup();
    const result = await service.sendTransaction('signed-xdr') as { ledger: number };
    expect(tw.submit).toHaveBeenCalledWith('signed-xdr');
    expect(result.ledger).toBe(1);
  });
});
