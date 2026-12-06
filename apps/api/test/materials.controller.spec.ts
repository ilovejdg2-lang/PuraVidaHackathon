import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MaterialsController } from '../src/materials/controller.js';
import { MaterialsService } from '../src/materials/service.js';
import { TrackingService } from '../src/materials/tracking.service.js';
import { USER_ID, sessionProvider } from './controller-test-helpers.js';

describe('MaterialsController (HTTP, mocked services/session)', () => {
  let app: INestApplication;
  let campaignId: string;
  let needId: string;
  let pledgeId: string;
  let contributionId: string;

  const materials = {
    listPublicNeeds: vi.fn(),
    createPledge: vi.fn(),
    listMine: vi.fn(),
    getMineDetail: vi.fn(),
    cancelPending: vi.fn(),
    markInTransit: vi.fn(),
    listForCampaignOrg: vi.fn(),
    receive: vi.fn(),
    rejectRemainder: vi.fn(),
  };

  const tracking = {
    listPoints: vi.fn(),
    lookupCode: vi.fn(),
    createPoint: vi.fn(),
    createContribution: vi.fn(),
    listMine: vi.fn(),
    getMine: vi.fn(),
    createPackages: vi.fn(),
    markInTransit: vi.fn(),
    cancelUnpacked: vi.fn(),
    receivePackage: vi.fn(),
    distribute: vi.fn(),
    listChat: vi.fn(),
    postChat: vi.fn(),
  };

  beforeEach(async () => {
    campaignId = randomUUID();
    needId = randomUUID();
    pledgeId = randomUUID();
    contributionId = randomUUID();
    for (const method of Object.values(materials)) {
      method.mockReset().mockResolvedValue({ ok: true });
    }
    for (const method of Object.values(tracking)) {
      method.mockReset().mockResolvedValue({ ok: true });
    }
    const moduleRef = await Test.createTestingModule({
      controllers: [MaterialsController],
      providers: [
        sessionProvider(),
        { provide: MaterialsService, useValue: materials },
        { provide: TrackingService, useValue: tracking },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  const auth = `Bearer token-${randomUUID()}`;
  const authed = (method: 'get' | 'post', path: string, body?: Record<string, unknown>) => {
    const r = request(app.getHttpServer())[method](path).set('Authorization', auth);
    return body !== undefined ? r.send(body) : r;
  };

  it('GET /v1/campaigns/:id/needs is public and validates the id', async () => {
    await request(app.getHttpServer())
      .get(`/v1/campaigns/${campaignId}/needs`)
      .expect(200)
      .expect((res) => expect(res.body).toMatchObject({ ok: true }));
    await request(app.getHttpServer()).get('/v1/campaigns/nope/needs').expect(400);
    expect(materials.listPublicNeeds).toHaveBeenCalledWith(campaignId);
  });

  it('GET /v1/campaigns/:id/material-points and /v1/material-codes/:code', async () => {
    await request(app.getHttpServer())
      .get(`/v1/campaigns/${campaignId}/material-points`)
      .expect(200);
    await request(app.getHttpServer()).get('/v1/material-codes/PK-12345678').expect(200);
    expect(tracking.lookupCode).toHaveBeenCalledWith('PK-12345678');
  });

  it('POST /v1/material-pledges validates and creates a pledge', async () => {
    await authed('post', '/v1/material-pledges', {
      needId,
      quantity: '10',
      idempotencyKey: randomUUID(),
    })
      .expect(201)
      .expect((res) => expect(res.body).toMatchObject({ ok: true }));
    expect(materials.createPledge).toHaveBeenCalledWith(USER_ID, expect.any(Object));
  });

  it('POST material-pledges rejects a zero quantity with 400', async () => {
    await authed('post', '/v1/material-pledges', {
      needId,
      quantity: '0',
      idempotencyKey: randomUUID(),
    }).expect(400);
    expect(materials.createPledge).not.toHaveBeenCalled();
  });

  it('POST material-pledges returns 401 without authorization', async () => {
    await request(app.getHttpServer())
      .post('/v1/material-pledges')
      .send({ needId, quantity: '10', idempotencyKey: randomUUID() })
      .expect(401);
  });

  it('GET /v1/me/material-pledges lists the caller pledges', async () => {
    await authed('get', '/v1/me/material-pledges').expect(200);
    await authed('get', `/v1/me/material-pledges/${pledgeId}`).expect(200);
    await authed('get', '/v1/me/material-pledges/nope').expect(400);
    expect(materials.listMine).toHaveBeenCalledWith(USER_ID);
    expect(materials.getMineDetail).toHaveBeenCalledWith(USER_ID, pledgeId);
  });

  it('POST /v1/me/material-pledges/:id/cancel and /in-transit', async () => {
    await authed('post', `/v1/me/material-pledges/${pledgeId}/cancel`, { note: 'Cambió el plan' }).expect(201);
    await authed('post', `/v1/me/material-pledges/${pledgeId}/in-transit`).expect(201);
    expect(materials.cancelPending).toHaveBeenCalledWith(USER_ID, pledgeId, 'Cambió el plan');
    expect(materials.markInTransit).toHaveBeenCalledWith(USER_ID, pledgeId);
  });

  it('GET /v1/me/campaigns/:id/material-pledges lists org pledges', async () => {
    await authed('get', `/v1/me/campaigns/${campaignId}/material-pledges`).expect(200);
    expect(materials.listForCampaignOrg).toHaveBeenCalledWith(USER_ID, campaignId);
  });

  it('POST /v1/me/material-pledges/:id/receive validates the body', async () => {
    await authed('post', `/v1/me/material-pledges/${pledgeId}/receive`, {
      acceptQuantity: '5',
      cancelRemainder: false,
    }).expect(201);
    expect(materials.receive).toHaveBeenCalledWith(USER_ID, pledgeId, expect.any(Object));
    await authed('post', `/v1/me/material-pledges/${pledgeId}/receive`, {
      acceptQuantity: '0',
      cancelRemainder: false,
    }).expect(400);
  });

  it('POST /v1/me/material-pledges/:id/reject-remainder', async () => {
    await authed('post', `/v1/me/material-pledges/${pledgeId}/reject-remainder`, {
      note: 'Se rechaza el resto',
    }).expect(201);
    expect(materials.rejectRemainder).toHaveBeenCalledWith(USER_ID, pledgeId, 'Se rechaza el resto');
  });

  it('POST /v1/me/campaigns/:id/material-points validates the body', async () => {
    await authed('post', `/v1/me/campaigns/${campaignId}/material-points`, {
      kind: 'dropoff',
      name: 'Bodega central',
      address: 'Limón centro',
    }).expect(201);
    expect(tracking.createPoint).toHaveBeenCalledWith(USER_ID, campaignId, expect.any(Object));
    await authed('post', `/v1/me/campaigns/${campaignId}/material-points`, {
      kind: 'nope',
      name: 'X',
      address: 'Y',
    }).expect(400);
  });

  it('POST /v1/material-contributions validates and creates a contribution', async () => {
    await authed('post', '/v1/material-contributions', {
      campaignId,
      lines: [{ needId, quantity: '3' }],
      idempotencyKey: randomUUID(),
    }).expect(201);
    expect(tracking.createContribution).toHaveBeenCalledWith(USER_ID, expect.any(Object));
    await authed('post', '/v1/material-contributions', {
      campaignId,
      lines: [],
      idempotencyKey: randomUUID(),
    }).expect(400);
  });

  it('GET /v1/me/material-contributions lists and details', async () => {
    await authed('get', '/v1/me/material-contributions').expect(200);
    await authed('get', `/v1/me/material-contributions/${contributionId}`).expect(200);
    expect(tracking.listMine).toHaveBeenCalledWith(USER_ID);
    expect(tracking.getMine).toHaveBeenCalledWith(USER_ID, contributionId);
  });

  it('POST /v1/me/material-contributions/:id/packages validates the body', async () => {
    await authed('post', `/v1/me/material-contributions/${contributionId}/packages`, {
      packages: [{ contents: [{ lineId: needId, quantity: '2' }] }],
    }).expect(201);
    expect(tracking.createPackages).toHaveBeenCalledWith(USER_ID, contributionId, expect.any(Object));
    await authed('post', `/v1/me/material-contributions/${contributionId}/packages`, {
      packages: [],
    }).expect(400);
  });

  it('POST /v1/me/material-contributions/:id/in-transit and /cancel', async () => {
    await authed('post', `/v1/me/material-contributions/${contributionId}/in-transit`).expect(201);
    await authed('post', `/v1/me/material-contributions/${contributionId}/cancel`, { note: 'Cancele' }).expect(201);
    expect(tracking.markInTransit).toHaveBeenCalledWith(USER_ID, contributionId);
    expect(tracking.cancelUnpacked).toHaveBeenCalledWith(USER_ID, contributionId, 'Cancele');
  });

  it('POST /v1/me/material-packages/receive validates the body', async () => {
    await authed('post', '/v1/me/material-packages/receive', {
      publicCode: 'PK-12345678',
    }).expect(201);
    expect(tracking.receivePackage).toHaveBeenCalledWith(USER_ID, expect.any(Object));
    await authed('post', '/v1/me/material-packages/receive', {
      publicCode: 'short',
    }).expect(400);
  });

  it('POST /v1/me/campaigns/:id/material-distributions validates the body', async () => {
    await authed('post', `/v1/me/campaigns/${campaignId}/material-distributions`, {
      needId,
      quantity: '4',
    }).expect(201);
    expect(tracking.distribute).toHaveBeenCalledWith(USER_ID, campaignId, expect.any(Object));
  });

  it('GET and POST /v1/me/material-contributions/:id/chat', async () => {
    await authed('get', `/v1/me/material-contributions/${contributionId}/chat`).expect(200);
    await authed('post', `/v1/me/material-contributions/${contributionId}/chat`, {
      body: 'Gracias por tu aporte',
    }).expect(201);
    expect(tracking.listChat).toHaveBeenCalledWith(USER_ID, contributionId);
    expect(tracking.postChat).toHaveBeenCalledWith(USER_ID, contributionId, 'Gracias por tu aporte');
  });
});
