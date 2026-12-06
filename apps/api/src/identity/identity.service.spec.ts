import { describe, expect, it, vi } from 'vitest';

const stellarMocks = vi.hoisted(() => ({
  verifyCavosMessage: vi.fn(),
}));

vi.mock('@humanitarian-platform/stellar', async () => {
  const actual = await vi.importActual('@humanitarian-platform/stellar');
  return { ...actual, ...stellarMocks };
});

import { IdentityService } from './service.js';
import { IdentityDatabase } from './database.js';
import type { PoolClient } from 'pg';

const USER = 'user-1';
const ORG = 'org-1';
const WALLET = 'GC3K26PMBNTXKWWOJ2VBIOHFEGFSMZHAJYMBV7LPPMYJH56SZMNHUPQ3';

type MakeDbOpts = {
  active?: boolean;
  platformAdmin?: boolean;
  memberships?: Array<{ organizationId: string; kind: string; role: string }>;
  wallets?: Array<{ id: string; address: string; network: string; verifiedAt: string | null }>;
  profileUpdated?: number;
  orgStatus?: string;
  orgFound?: boolean;
  updateError?: { code: string };
  geoPrefsRow?: { notify_enabled?: boolean; notify_email?: string | null; notify_countries?: string[]; notify_subdivisions?: string[] };
  challengeDeleteRows?: Array<{ address: string; message: string }>;
  walletInsert?: { rows: Array<{ id: string; address: string }> };
};

function makeDb(opts: MakeDbOpts = {}) {
  const query = vi.fn(async (sql: string): Promise<{ rows: unknown[]; rowCount?: number }> => {
    if (sql.includes('insert into resq.profiles(id) values ($1) on conflict do nothing')) {
      return { rows: [] };
    }
    if (sql.includes('select active, platform_admin, phone, address_city, country_code') ||
        sql.includes('select active from resq.profiles where id=$1')) {
      return {
        rows: [{
          active: opts.active ?? true,
          platform_admin: opts.platformAdmin ?? false,
          phone: '+506 8888 8888',
          address_city: 'San José',
          country_code: 'CR',
        }],
      };
    }
    if (sql.includes('select notify_enabled, notify_email, notify_countries, notify_subdivisions')) {
      return { rows: opts.geoPrefsRow ? [opts.geoPrefsRow] : [] };
    }
    if (sql.includes('from resq.memberships m')) {
      return { rows: (opts.memberships ?? []).map((m) => ({ organizationId: m.organizationId, kind: m.kind, role: m.role })) };
    }
    if (sql.includes('from resq.wallets where user_id')) {
      return { rows: opts.wallets ?? [] };
    }
    if (sql.includes('update resq.profiles set phone')) {
      return { rows: [], rowCount: opts.profileUpdated ?? 1 };
    }
    if (sql.includes('set notify_enabled=$2')) {
      if (opts.updateError) throw opts.updateError;
      return { rows: [], rowCount: 1 };
    }
    if (sql.includes('select status from resq.organizations where id=')) {
      if (opts.orgFound === false) return { rows: [] };
      return { rows: [{ status: opts.orgStatus ?? 'verified' }] };
    }
    if (sql.includes('insert into resq.organizations(name,kind,categories)')) {
      return { rows: [{ id: 'org-new' }] };
    }
    if (sql.includes('delete from resq.challenges where id=')) {
      return { rows: opts.challengeDeleteRows ?? [] };
    }
    if (sql.includes('insert into resq.wallets')) {
      return opts.walletInsert ?? { rows: [] };
    }
    if (sql.includes('select id,address from resq.wallets where user_id')) {
      return opts.walletInsert ?? { rows: [{ id: 'w-1', address: WALLET }] };
    }
    if (sql.includes('from resq.designations d') || sql.includes('from resq.designations')) {
      return { rows: [] };
    }
    if (sql.includes('insert into resq.designations')) {
      return { rows: [] };
    }
    if (sql.includes('insert into resq.audit')) {
      return { rows: [] };
    }
    if (sql.includes('pg_advisory_xact_lock')) {
      return { rows: [] };
    }
    return { rows: [] };
  });
  const client = { query };
  const database = { transaction: (fn: (client: PoolClient) => unknown) => fn(client as unknown as PoolClient) };
  return { query, database: database as unknown as IdentityDatabase };
}

beforeEach(() => {
  stellarMocks.verifyCavosMessage.mockReset();
});

describe('IdentityService.updateProfileContact', () => {
  it('Given a country outside the LatAm catalog, when updating contact, then it is a bad request', async () => {
    const { database } = makeDb();
    const service = new IdentityService(database);
    await expect(
      service.updateProfileContact(USER, { phone: '+100', addressCity: 'X', countryCode: 'ZZ' }),
    ).rejects.toThrow('fuera del catálogo');
  });

  it('Given a valid contact patch, when updating, then it returns the refreshed profile', async () => {
    const { database, query } = makeDb({ memberships: [{ organizationId: ORG, kind: 'ngo', role: 'operator' }] });
    const service = new IdentityService(database);
    const profile = await service.updateProfileContact(USER, { phone: '+506 8888 8888', addressCity: 'San José', countryCode: 'CR' });
    expect(profile.id).toBe(USER);
    expect(profile.countryCode).toBe('CR');
    expect(query.mock.calls.some(([sql]) => sql.includes('set phone=$2'))).toBe(true);
  });
});

describe('IdentityService.updateGeoPrefs', () => {
  it('Given a missing geo migration column, when updating prefs, then it surfaces the migration requirement', async () => {
    const { database } = makeDb({ updateError: { code: '42703' } });
    const service = new IdentityService(database);
    await expect(
      service.updateGeoPrefs(USER, { notifyEnabled: true, notifyEmail: 'a@b.c', notifyCountries: [], notifySubdivisions: [] }),
    ).rejects.toThrow('Falta aplicar la migración');
  });

  it('Given valid geo prefs, when updating, then it returns the refreshed profile', async () => {
    const { database } = makeDb();
    const service = new IdentityService(database);
    const profile = await service.updateGeoPrefs(USER, { notifyEnabled: true, notifyEmail: 'a@b.c', notifyCountries: ['cr'], notifySubdivisions: [] });
    expect(profile).toMatchObject({ id: USER, geoPrefs: { notifyEnabled: false } });
  });
});

describe('IdentityService.administer', () => {
  it('Given a non-admin actor, when administering, then it is forbidden', async () => {
    const { database } = makeDb({ platformAdmin: false });
    const service = new IdentityService(database);
    await expect(
      service.administer(USER, 'reason', { op: 'create', name: 'Org', kind: 'ngo', categories: [] }),
    ).rejects.toThrow('Forbidden');
  });

  it('Given a supplier without categories, when creating, then it is a bad request', async () => {
    const { database } = makeDb({ platformAdmin: true });
    const service = new IdentityService(database);
    await expect(
      service.administer(USER, 'reason', { op: 'create', name: 'Supplier', kind: 'supplier', categories: [] }),
    ).rejects.toThrow('Categorías de proveedor');
  });

  it('Given an unknown organization status change, when administering, then it is not found', async () => {
    const { database } = makeDb({ platformAdmin: true, orgFound: false });
    const service = new IdentityService(database);
    await expect(
      service.administer(USER, 'reason', { op: 'status', org: ORG, status: 'verified' }),
    ).rejects.toThrow('Not Found');
  });
});

describe('IdentityService.challenge', () => {
  it('Given an invalid Stellar address, when challenging, then it is a bad request', async () => {
    const { database } = makeDb();
    const service = new IdentityService(database);
    expect(() => service.challenge(USER, 'not-an-address')).toThrow('Dirección Stellar inválida');
  });

  it('Given a missing wallet domain, when challenging, then the service is unavailable', async () => {
    const prev = process.env.WALLET_DOMAIN;
    delete process.env.WALLET_DOMAIN;
    const { database } = makeDb();
    const service = new IdentityService(database);
    expect(() => service.challenge(USER, WALLET)).toThrow('Falta el dominio');
    if (prev !== undefined) process.env.WALLET_DOMAIN = prev;
  });

  it('Given a validated address and a configured domain, when challenging, then it returns a challenge message', async () => {
    const prev = process.env.WALLET_DOMAIN;
    process.env.WALLET_DOMAIN = 'wallet.example.com';
    const { database } = makeDb();
    const service = new IdentityService(database);
    const challenge = await service.challenge(USER, WALLET);
    expect(challenge.message).toContain('wallet.example.com');
    expect(challenge.message).toContain(WALLET);
    if (prev !== undefined) process.env.WALLET_DOMAIN = prev; else delete process.env.WALLET_DOMAIN;
  });
});

describe('IdentityService.verify', () => {
  it('Given an expired or consumed challenge, when verifying, then it is a bad request', async () => {
    const { database } = makeDb({ challengeDeleteRows: [] });
    const service = new IdentityService(database);
    await expect(service.verify(USER, 'id-1', Buffer.from('x'.repeat(64)).toString('base64')))
      .rejects.toThrow('Prueba inválida o vencida');
  });

  it('Given a forged signature on a valid challenge, when verifying, then it is a bad request', async () => {
    const { database } = makeDb({ challengeDeleteRows: [{ address: WALLET, message: 'ResQ Network · vincular' }] });
    stellarMocks.verifyCavosMessage.mockImplementation(() => false);
    const service = new IdentityService(database);
    await expect(service.verify(USER, 'id-1', Buffer.from('x'.repeat(64)).toString('base64')))
      .rejects.toThrow('Prueba inválida o vencida');
  });
});

describe('IdentityService.designatedWallet / designateOwnWallet', () => {
  it('Given no active designation, when reading the designated wallet, then it is not found', async () => {
    const { database } = makeDb();
    const service = new IdentityService(database);
    await expect(service.designatedWallet(ORG, USER, 'testnet')).rejects.toThrow('Sin dirección designada vigente');
  });

  it('Given a non-operator or mismatched wallet, when designating, then it conflicts', async () => {
    const { database } = makeDb();
    const service = new IdentityService(database);
    await expect(service.designateOwnWallet(USER, ORG, 'w-1')).rejects.toThrow('Necesitás ser operador');
  });
});
