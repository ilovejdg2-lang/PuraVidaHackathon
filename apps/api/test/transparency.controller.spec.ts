import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TransparencyController } from '../src/transparency/controller.js';
import { TransparencyService } from '../src/transparency/service.js';
import { TX_HASH, USER_ID, sessionProvider } from './controller-test-helpers.js';

describe('TransparencyController (HTTP, mocked services/session)', () => {
  let app: INestApplication;
  let campaignId: string;
  let disbursementId: string;

  const transparency = {
    getTransparency: vi.fn(),
    listMovements: vi.fn(),
    listDisbursements: vi.fn(),
    listPublicEvidences: vi.fn(),
    createDisbursement: vi.fn(),
    transitionDisbursement: vi.fn(),
    confirmDisbursement: vi.fn(),
    createEvidence: vi.fn(),
  };

  beforeEach(async () => {
    campaignId = randomUUID();
    disbursementId = randomUUID();
    for (const method of Object.values(transparency)) {
      method.mockReset().mockResolvedValue({ ok: true });
    }
    const moduleRef = await Test.createTestingModule({
      controllers: [TransparencyController],
      providers: [sessionProvider(), { provide: TransparencyService, useValue: transparency }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  const auth = `Bearer token-${randomUUID()}`;
  const path = (suffix: string) => `/v1/campaigns/${campaignId}${suffix}`;
  const authed = (method: 'get' | 'post', suffix: string, body?: Record<string, unknown>) => {
    const r = request(app.getHttpServer())[method](path(suffix)).set('Authorization', auth);
    return body !== undefined ? r.send(body) : r;
  };

  it('GET public transparency endpoints are unauthenticated', async () => {
    await request(app.getHttpServer())
      .get(path('/transparency'))
      .expect(200)
      .expect((res) => expect(res.body).toMatchObject({ ok: true }));
    await request(app.getHttpServer()).get(path('/movements')).expect(200);
    await request(app.getHttpServer()).get(path('/disbursements')).expect(200);
    await request(app.getHttpServer()).get(path('/evidences')).expect(200);
    expect(transparency.getTransparency).toHaveBeenCalledWith(campaignId);
    expect(transparency.listMovements).toHaveBeenCalledWith(campaignId, expect.any(Object));
  });

  it('GET movements validates pagination query', async () => {
    await request(app.getHttpServer()).get(path('/movements') + '?page=0').expect(400);
  });

  it('GET public endpoints reject a malformed campaign id with 400', async () => {
    await request(app.getHttpServer()).get('/v1/campaigns/nope/transparency').expect(400);
  });

  it('POST /v1/campaigns/:id/disbursements validates and creates', async () => {
    await authed('post', '/disbursements', {
      amount: '100',
      recipientLabel: 'Proveedor local',
      justification: 'Compra de insumos aprobada por el comité.',
    })
      .expect(201)
      .expect((res) => expect(res.body).toMatchObject({ ok: true }));
    expect(transparency.createDisbursement).toHaveBeenCalledWith(
      USER_ID,
      campaignId,
      expect.any(Object),
    );
  });

  it('POST disbursements rejects an invalid amount with 400', async () => {
    await authed('post', '/disbursements', {
      amount: 'cero',
      recipientLabel: 'Proveedor',
      justification: 'Justificación válida con longitud suficiente.',
    }).expect(400);
  });

  it('POST disbursements returns 401 without authorization', async () => {
    await request(app.getHttpServer())
      .post(path('/disbursements'))
      .send({ amount: '100', recipientLabel: 'X', justification: 'Justificación válida aquí.' })
      .expect(401);
  });

  it('POST /v1/campaigns/:id/disbursements/:disbursementId/status validates status', async () => {
    await authed('post', `/disbursements/${disbursementId}/status`, {
      status: 'approved',
      reason: 'Aprobado por la junta.',
    }).expect(201);
    expect(transparency.transitionDisbursement).toHaveBeenCalledWith(
      USER_ID,
      campaignId,
      disbursementId,
      'approved',
      'Aprobado por la junta.',
      undefined,
    );
    await authed('post', `/disbursements/${disbursementId}/status`, {
      status: 'bogus',
      reason: 'xx',
    }).expect(400);
  });

  it('POST /v1/campaigns/:id/disbursements/:disbursementId/confirm validates tx hash', async () => {
    await authed('post', `/disbursements/${disbursementId}/confirm`, {
      txHash: TX_HASH,
    }).expect(201);
    expect(transparency.confirmDisbursement).toHaveBeenCalledWith(
      USER_ID,
      campaignId,
      disbursementId,
      TX_HASH,
      0,
      'Confirmación on-chain registrada',
    );
    await authed('post', `/disbursements/${disbursementId}/confirm`, {
      txHash: 'not-a-hash',
    }).expect(400);
  });

  it('POST /v1/campaigns/:id/evidences validates the body', async () => {
    await authed('post', '/evidences', {
      title: 'Recibo',
      description: 'Recibo de la compra realizada.',
      fileKind: 'document',
      publicUrl: 'https://example.com/recibo.pdf',
    }).expect(201);
    expect(transparency.createEvidence).toHaveBeenCalledWith(
      USER_ID,
      campaignId,
      expect.any(Object),
    );
    await authed('post', '/evidences', {
      title: 'Recibo',
      description: 'Descripción.',
      fileKind: 'document',
      publicUrl: 'http://insecure.example.com/x',
    }).expect(400);
  });
});
