import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { IdentityController } from '../src/identity/controller.js';
import { IdentityService } from '../src/identity/service.js';
import { G_ADDRESS, OTHER_USER_ID, USER_ID, sessionProvider } from './controller-test-helpers.js';

describe('IdentityController (HTTP, mocked services/session)', () => {
  let app: INestApplication;
  let orgId: string;
  let walletId: string;

  const identity = {
    me: vi.fn(),
    updateProfileContact: vi.fn(),
    updateGeoPrefs: vi.fn(),
    directory: vi.fn(),
    createDemoOrganization: vi.fn(),
    administer: vi.fn(),
    challenge: vi.fn(),
    verify: vi.fn(),
    designateOwnWallet: vi.fn(),
  };

  beforeEach(async () => {
    orgId = randomUUID();
    walletId = randomUUID();
    identity.me.mockReset().mockResolvedValue({ id: USER_ID, wallets: [], memberships: [] });
    identity.updateProfileContact.mockReset().mockResolvedValue({ id: USER_ID });
    identity.updateGeoPrefs.mockReset().mockResolvedValue({ id: USER_ID });
    identity.directory.mockReset().mockResolvedValue([]);
    identity.createDemoOrganization.mockReset().mockResolvedValue({ id: orgId, created: true });
    identity.administer.mockReset().mockResolvedValue({ id: orgId });
    identity.challenge.mockReset().mockResolvedValue({ id: randomUUID(), message: 'msg', expiresAt: 'x' });
    identity.verify.mockReset().mockResolvedValue({ id: walletId, address: G_ADDRESS });
    identity.designateOwnWallet.mockReset().mockResolvedValue({ organizationId: orgId, walletId });
    const moduleRef = await Test.createTestingModule({
      controllers: [IdentityController],
      providers: [sessionProvider(), { provide: IdentityService, useValue: identity }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  const auth = `Bearer token-${randomUUID()}`;
  const authed = (method: 'get' | 'post' | 'patch', path: string, body?: Record<string, unknown>) => {
    const r = request(app.getHttpServer())[method](path).set('Authorization', auth);
    return body !== undefined ? r.send(body) : r;
  };

  it('GET /v1/me returns the actor profile', async () => {
    await authed('get', '/v1/me')
      .expect(200)
      .expect((res) => expect(res.body).toMatchObject({ id: USER_ID }));
    expect(identity.me).toHaveBeenCalledWith(USER_ID);
  });

  it.each([USER_ID, OTHER_USER_ID])(
    'GET /v1/me propagates the resolved session subject %s',
    async (subject) => {
      identity.me.mockReset();
      const subModule = await Test.createTestingModule({
        controllers: [IdentityController],
        providers: [
          sessionProvider('ok', subject),
          { provide: IdentityService, useValue: identity },
        ],
      }).compile();
      const subApp = subModule.createNestApplication();
      await subApp.init();
      try {
        await request(subApp.getHttpServer())
          .get('/v1/me')
          .set('Authorization', auth)
          .expect(200);
        expect(identity.me).toHaveBeenCalledWith(subject);
      } finally {
        await subApp.close();
      }
    },
  );

  it('GET /v1/me returns 401 without authorization', async () => {
    await request(app.getHttpServer()).get('/v1/me').expect(401);
  });

  it('PATCH /v1/me/profile validates the body', async () => {
    await authed('patch', '/v1/me/profile', {
      phone: '+50688888888',
      addressCity: 'San José',
      countryCode: 'CR',
    }).expect(200);
    expect(identity.updateProfileContact).toHaveBeenCalledWith(USER_ID, expect.any(Object));
    await authed('patch', '/v1/me/profile', {
      phone: '+50688888888',
      addressCity: 'San José',
      countryCode: 'XX',
    }).expect(400);
  });

  it('PATCH /v1/me/geo-prefs validates the body', async () => {
    await authed('patch', '/v1/me/geo-prefs', {
      notifyEnabled: true,
      notifyEmail: 'a@b.com',
      notifyCountries: ['CR'],
      notifySubdivisions: [],
    }).expect(200);
    expect(identity.updateGeoPrefs).toHaveBeenCalledWith(USER_ID, expect.any(Object));
    await authed('patch', '/v1/me/geo-prefs', {
      notifyEnabled: true,
      notifyEmail: 'invalid',
      notifyCountries: [],
      notifySubdivisions: [],
    }).expect(400);
  });

  it('GET /v1/organizations and /v1/suppliers are public directories', async () => {
    await request(app.getHttpServer()).get('/v1/organizations').expect(200);
    await request(app.getHttpServer()).get('/v1/suppliers').expect(200);
    expect(identity.directory).toHaveBeenNthCalledWith(1, false);
    expect(identity.directory).toHaveBeenNthCalledWith(2, true);
  });

  it('POST /v1/me/demo-organization validates the name', async () => {
    await authed('post', '/v1/me/demo-organization', { name: 'Mi ONG' })
      .expect(201)
      .expect((res) => expect(res.body.created).toBe(true));
    expect(identity.createDemoOrganization).toHaveBeenCalledWith(USER_ID, 'Mi ONG');
    await authed('post', '/v1/me/demo-organization', { name: 'x' }).expect(400);
  });

  it('POST /v1/admin/changes validates the change payload', async () => {
    await authed('post', '/v1/admin/changes', {
      reason: 'Alta de organización',
      change: { op: 'create', name: 'ONG Nueva', kind: 'ngo', categories: [] },
    }).expect(201);
    expect(identity.administer).toHaveBeenCalledWith(USER_ID, 'Alta de organización', expect.any(Object));
    await authed('post', '/v1/admin/changes', {
      reason: 'Alta de organización',
      change: { op: 'bogus' },
    }).expect(400);
  });

  it('POST /v1/admin/changes returns 401 without authorization', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/changes')
      .send({ reason: 'x', change: { op: 'create', name: 'X', kind: 'ngo', categories: [] } })
      .expect(401);
  });

  it('POST /v1/me/wallets/challenges validates network and address', async () => {
    await authed('post', '/v1/me/wallets/challenges', {
      network: 'testnet',
      address: G_ADDRESS,
    }).expect(201);
    expect(identity.challenge).toHaveBeenCalledWith(USER_ID, G_ADDRESS);
    await authed('post', '/v1/me/wallets/challenges', {
      network: 'mainnet',
      address: G_ADDRESS,
    }).expect(400);
  });

  it('POST /v1/me/wallets/verify validates id and signature length', async () => {
    const signature = Buffer.alloc(66).toString('base64');
    await authed('post', '/v1/me/wallets/verify', {
      id: walletId,
      signature,
    }).expect(201);
    expect(identity.verify).toHaveBeenCalledWith(USER_ID, walletId, signature);
    await authed('post', '/v1/me/wallets/verify', {
      id: walletId,
      signature: 'tooshort',
    }).expect(400);
  });

  it('POST /v1/me/organizations/:orgId/designation validates the wallet id', async () => {
    await authed('post', `/v1/me/organizations/${orgId}/designation`, { walletId }).expect(201);
    expect(identity.designateOwnWallet).toHaveBeenCalledWith(USER_ID, orgId, walletId);
    await authed('post', '/v1/me/organizations/nope/designation', { walletId }).expect(400);
  });
});
