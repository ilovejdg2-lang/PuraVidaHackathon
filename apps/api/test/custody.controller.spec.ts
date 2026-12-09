import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CustodyController } from '../src/custody/controller.js';
import { CustodyService } from '../src/custody/service.js';
import { AutoReleaseService } from '../src/custody/auto-release.service.js';
import {
  BASE64_XDR,
  G_ADDRESS,
  USER_ID,
  sessionProvider,
} from './controller-test-helpers.js';

describe('CustodyController (HTTP, mocked services/session)', () => {
  let app: INestApplication;
  let campaignId: string;
  let releaseId: string;
  let evidenceId: string;

  const custody = {
    prepareDeploy: vi.fn(),
    submitDeploy: vi.fn(),
    reconcileDeploy: vi.fn(),
    balances: vi.fn(),
    evidences: vi.fn(),
    uploadEvidence: vi.fn(),
    request: vi.fn(),
    review: vi.fn(),
    prepareApproval: vi.fn(),
    submitApproval: vi.fn(),
    prepare: vi.fn(),
    submit: vi.fn(),
    reconcile: vi.fn(),
  };

  const deployBody = () => ({
    signer: G_ADDRESS,
    admin: G_ADDRESS,
    approver: G_ADDRESS,
    releaseSigner: G_ADDRESS,
    disputeResolver: G_ADDRESS,
    platform: G_ADDRESS,
  });

  beforeEach(async () => {
    campaignId = randomUUID();
    releaseId = randomUUID();
    evidenceId = randomUUID();
    for (const method of Object.values(custody)) {
      method.mockReset().mockResolvedValue({ ok: true });
    }
    const moduleRef = await Test.createTestingModule({
      controllers: [CustodyController],
      providers: [sessionProvider(), { provide: CustodyService, useValue: custody },
        { provide: AutoReleaseService, useValue: { status: vi.fn() } }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  const auth = `Bearer token-${randomUUID()}`;
  const path = (suffix: string) => `/v1/campaigns/${campaignId}/custody${suffix}`;
  const authed = (method: 'get' | 'post', suffix: string, body?: Record<string, unknown>) => {
    const r = request(app.getHttpServer())[method](path(suffix)).set('Authorization', auth);
    return body !== undefined ? r.send(body) : r;
  };

  it('POST deploy/prepare validates and returns the prepared deploy', async () => {
    await authed('post', '/deploy/prepare', deployBody())
      .expect(201)
      .expect((res) => expect(res.body).toMatchObject({ ok: true }));
    expect(custody.prepareDeploy).toHaveBeenCalledWith(USER_ID, campaignId, expect.any(Object));
  });

  it('POST deploy/prepare returns 401 without authorization', async () => {
    await request(app.getHttpServer()).post(path('/deploy/prepare')).send(deployBody()).expect(401);
  });

  it('POST deploy/prepare rejects an invalid campaign id with 400', async () => {
    await request(app.getHttpServer())
      .post('/v1/campaigns/nope/custody/deploy/prepare')
      .set('Authorization', auth)
      .send(deployBody())
      .expect(400);
  });

  it('POST deploy/submit submits a signed XDR', async () => {
    await authed('post', '/deploy/submit', { signedXdr: BASE64_XDR }).expect(201);
    expect(custody.submitDeploy).toHaveBeenCalledWith(USER_ID, campaignId, BASE64_XDR);
  });

  it('POST deploy/submit rejects an invalid XDR with 400', async () => {
    await authed('post', '/deploy/submit', { signedXdr: 'short' }).expect(400);
  });

  it('POST deploy/reconcile reconciles', async () => {
    await authed('post', '/deploy/reconcile').expect(201);
    expect(custody.reconcileDeploy).toHaveBeenCalledWith(USER_ID, campaignId);
  });

  it('GET balances is public and validates the campaign id', async () => {
    await request(app.getHttpServer())
      .get(path('/balances'))
      .expect(200)
      .expect((res) => expect(res.body).toMatchObject({ ok: true }));
    await request(app.getHttpServer()).get('/v1/campaigns/nope/custody/balances').expect(400);
  });

  it('GET evidences requires authorization', async () => {
    await authed('get', '/evidences').expect(200);
    await request(app.getHttpServer()).get(path('/evidences')).expect(401);
  });

  it('POST evidences/upload accepts a JPEG with title/description query params', async () => {
    await request(app.getHttpServer())
      .post(path('/evidences/upload'))
      .set('Authorization', auth)
      .set('Content-Type', 'image/jpeg')
      .query({ title: 'Foto', description: 'Evidencia de entrega' })
      .send(Buffer.from([1, 2, 3]))
      .expect(201)
      .expect((res) => expect(res.body).toMatchObject({ ok: true }));
    expect(custody.uploadEvidence).toHaveBeenCalledWith(
      USER_ID,
      campaignId,
      'Foto',
      'Evidencia de entrega',
      'image/jpeg',
      expect.any(Buffer),
    );
  });

  it('POST evidences/upload rejects an unsupported content type with 400', async () => {
    await request(app.getHttpServer())
      .post(path('/evidences/upload'))
      .set('Authorization', auth)
      .set('Content-Type', 'text/plain')
      .query({ title: 'Foto', description: 'Evidencia' })
      .send('plain text')
      .expect(400);
  });

  it('POST releases validates the request body', async () => {
    await authed('post', '/releases', {
      justification: 'Entrega aprobada por el comité de emergencia.',
      evidenceIds: [evidenceId],
    })
      .expect(201)
      .expect((res) => expect(res.body).toMatchObject({ ok: true }));
    expect(custody.request).toHaveBeenCalledWith(
      USER_ID,
      campaignId,
      expect.stringMatching(/Entrega/),
      [evidenceId],
      undefined,
    );
  });

  it('POST releases forwards an approved supplier earmark', async () => {
    await authed('post', '/releases', {
      justification: 'Entrega aprobada por el comité de emergencia.',
      evidenceIds: [evidenceId],
      supplierOrgId: '0f9a4d6b-4c3e-4f2a-9b1d-7c8e2a3b4c5d',
    }).expect(201);
    expect(custody.request).toHaveBeenCalledWith(
      USER_ID,
      campaignId,
      expect.stringMatching(/Entrega/),
      [evidenceId],
      '0f9a4d6b-4c3e-4f2a-9b1d-7c8e2a3b4c5d',
    );
  });

  it('POST releases rejects a too-short justification with 400', async () => {
    await authed('post', '/releases', {
      justification: 'corto',
      evidenceIds: [evidenceId],
    }).expect(400);
  });

  it('POST releases/:releaseId/review reviews a release', async () => {
    await authed('post', `/releases/${releaseId}/review`, { address: G_ADDRESS }).expect(201);
    expect(custody.review).toHaveBeenCalledWith(USER_ID, campaignId, releaseId, G_ADDRESS);
  });

  it('POST releases/:releaseId/approval/prepare and /approval/submit', async () => {
    await authed('post', `/releases/${releaseId}/approval/prepare`, { address: G_ADDRESS }).expect(201);
    await authed('post', `/releases/${releaseId}/approval/submit`, {
      signedXdr: BASE64_XDR,
    }).expect(201);
    expect(custody.prepareApproval).toHaveBeenCalledTimes(1);
    expect(custody.submitApproval).toHaveBeenCalledTimes(1);
  });

  it('POST releases/:releaseId/prepare and /submit and /reconcile', async () => {
    await authed('post', `/releases/${releaseId}/prepare`, { address: G_ADDRESS }).expect(201);
    await authed('post', `/releases/${releaseId}/submit`, {
      signedXdr: BASE64_XDR,
    }).expect(201);
    await authed('post', `/releases/${releaseId}/reconcile`).expect(201);
    expect(custody.prepare).toHaveBeenCalledTimes(1);
    expect(custody.submit).toHaveBeenCalledTimes(1);
    expect(custody.reconcile).toHaveBeenCalledWith(USER_ID, campaignId, releaseId);
  });
});
