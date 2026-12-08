import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoEscrowRoles } from './demo-roles.js';

const addresses = {
  ESCROW_DEMO_APPROVER_ADDRESS: 'GAXBOG32VYW4BIEHGLEOXBYA32A4LZOIJCPWYVFU2I52OPBK6VBQQHSW',
  ESCROW_DEMO_RELEASE_SIGNER_ADDRESS: 'GDRB52ZC2ZA3Z4J74VWK7LV5LCVN4KO3W3MMGKNW4U4VQOJIGLIXSR7Q',
  ESCROW_DEMO_DISPUTE_RESOLVER_ADDRESS: 'GAIGKHET5O26O4RY6YQOEE2KO67YL5HPPDT2HZ52FI6C3FT6THK35DP4',
  ESCROW_DEMO_PLATFORM_ADDRESS: 'GC4Q24YYLT6UF5X4AA2G43ZDCMDDUJB5QBRFA57OKCL5KJCPYNEPR2TD',
};

afterEach(() => vi.unstubAllEnvs());

function stubAddresses(overrides: Partial<typeof addresses> = {}) {
  Object.entries({ ...addresses, ...overrides }).forEach(([key, value]) => {
    vi.stubEnv(key, value);
  });
}

describe('demo escrow roles', () => {
  it('Given four configured Testnet addresses, when loading the defaults, then it returns the role mapping', () => {
    stubAddresses();

    expect(demoEscrowRoles()).toEqual({
      approver: addresses.ESCROW_DEMO_APPROVER_ADDRESS,
      releaseSigner: addresses.ESCROW_DEMO_RELEASE_SIGNER_ADDRESS,
      disputeResolver: addresses.ESCROW_DEMO_DISPUTE_RESOLVER_ADDRESS,
      platform: addresses.ESCROW_DEMO_PLATFORM_ADDRESS,
    });
  });

  it('Given one missing address, when loading the defaults, then it explains which configuration is missing', () => {
    stubAddresses({ ESCROW_DEMO_PLATFORM_ADDRESS: '' });

    expect(() => demoEscrowRoles()).toThrow('ESCROW_DEMO_PLATFORM_ADDRESS');
  });

  it('Given duplicate role addresses, when loading the defaults, then it refuses an ambiguous escrow', () => {
    stubAddresses({
      ESCROW_DEMO_PLATFORM_ADDRESS: addresses.ESCROW_DEMO_APPROVER_ADDRESS,
    });

    expect(() => demoEscrowRoles()).toThrow('deben ser distintas');
  });
});
