import { describe, expect, it, vi } from 'vitest';
import type { PoolClient } from 'pg';
import type { IdentityDatabase } from './database.js';
import { IdentityService } from './service.js';

function setup(existing?: { id: string; name: string; status: string; active: boolean; role: string }, active = true) {
  const db = { query: vi.fn(async (sql: string): Promise<{ rows: Record<string, unknown>[] }> => {
    if (sql.startsWith('select active, platform_admin')) return { rows: [{ active, platform_admin: false }] };
    if (sql.includes('from resq.demo_organization_owners')) return { rows: existing ? [existing] : [] };
    if (sql.includes('insert into resq.organizations')) return { rows: [{ id: 'org-1', name: '[Demo Testnet] Mi ONG' }] };
    return { rows: [] };
  }) };
  const database = { transaction: (work: (client: PoolClient) => unknown) => work(db as unknown as PoolClient) } as IdentityDatabase;
  return { service: new IdentityService(database), db };
}

describe('Demo organization onboarding', () => {
  it('Given an active user, when onboarding, then create only their demo NGO and operator membership', async () => {
    const { service, db } = setup();
    await expect(service.createDemoOrganization('user-1', 'Mi ONG'))
      .resolves.toMatchObject({ id: 'org-1', demo: true, created: true });
    const sql = db.query.mock.calls.map(([statement]) => statement).join('\n');
    expect(sql).toContain("values ($1,'ngo','verified',true)");
    expect(sql).toContain("values ($1,$2,'operator',true)");
    expect(sql).not.toContain('platform_admin=true');
    expect(sql).toContain('pg_advisory_xact_lock');
  });

  it('Given a retried request, when onboarding again, then return the same organization without inserts', async () => {
    const { service, db } = setup({ id: 'org-1', name: '[Demo Testnet] Mi ONG',
      status: 'verified', active: true, role: 'operator' });
    await expect(service.createDemoOrganization('user-1', 'Otro nombre'))
      .resolves.toMatchObject({ id: 'org-1', created: false });
    expect(db.query.mock.calls.some(([sql]) => sql.includes('insert into resq.organizations'))).toBe(false);
  });

  it('Given a revoked membership, when retrying onboarding, then refuse to reactivate it', async () => {
    const { service, db } = setup({ id: 'org-1', name: '[Demo Testnet] Mi ONG',
      status: 'verified', active: false, role: 'operator' });
    await expect(service.createDemoOrganization('user-1', 'Mi ONG')).rejects.toThrow('no está habilitada');
    expect(db.query.mock.calls.some(([sql]) => sql.includes('insert into resq.organizations'))).toBe(false);
  });

  it('Given a suspended user, when onboarding, then do not create an organization', async () => {
    const { service, db } = setup(undefined, false);
    await expect(service.createDemoOrganization('user-1', 'Mi ONG')).rejects.toThrow('Perfil suspendido');
    expect(db.query.mock.calls.some(([sql]) => sql.includes('insert into resq.organizations'))).toBe(false);
  });
});
