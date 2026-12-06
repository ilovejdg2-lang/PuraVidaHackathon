import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DonationsController } from '../src/donations/controller.js';
import { DonationsService } from '../src/donations/service.js';
import {
  BASE64_XDR,
  G_ADDRESS,
  TX_HASH,
  USER_ID,
  sessionProvider,
} from './controller-test-helpers.js';

describe('DonationsController (HTTP, mocked services/session)', () => {
  let app: INestApplication;
  let user: string;
  let campaignId: string;
  let walletId: string;
  let donationId: string;

  const donations = {
    balance: vi.fn(),
    history: vi.fn(),
    receipt: vi.fn(),
    preview: vi.fn(),
    prepare: vi.fn(),
    submit: vi.fn(),
    reconcile: vi.fn(),
  };

  async function makeApp(mode: 'ok' | 'unavailable' = 'ok') {
    const moduleRef = await Test.createTestingModule({
      controllers: [DonationsController],
      providers: [sessionProvider(mode), { provide: DonationsService, useValue: donations }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  }

  beforeEach(async () => {
    user = randomUUID();
    campaignId = randomUUID();
    walletId = randomUUID();
    donationId = randomUUID();
    donations.balance.mockReset().mockResolvedValue({
      status: 'ready',
      usdcAvailable: '10',
      walletId,
    });
    donations.history.mockReset().mockResolvedValue({
      items: [{ id: donationId, amount: '40' }],
      nextCursor: null,
      totalConfirmed: '40',
    });
    donations.receipt.mockReset().mockResolvedValue({
      id: donationId,
      amount: '40',
      status: 'confirmed',
      network: 'testnet',
      assetCode: 'USDC',
      explorerUrl: null,
    });
    donations.preview.mockReset().mockResolvedValue({
      status: 'ready',
      usdcAvailable: '10',
      walletId,
      name: 'Campaña',
      organization: 'ONG',
      contractId: CONTRACT_PLACEHOLDER,
    });
    donations.prepare.mockReset().mockResolvedValue({
      id: donationId,
      unsignedXdr: 'AAAA',
      amount: '40',
      contractId: CONTRACT_PLACEHOLDER,
      hash: null,
      status: 'pending',
      network: 'testnet',
    });
    donations.submit.mockReset().mockResolvedValue({
      id: donationId,
      hash: TX_HASH,
      relayAccepted: true,
    });
    donations.reconcile.mockReset().mockResolvedValue({
      id: donationId,
      amount: '40',
      status: 'confirmed',
      network: 'testnet',
    });
    await makeApp();
  });

  afterEach(async () => {
    await app?.close();
  });

  const auth = `Bearer token-${randomUUID()}`;
  const pub = (path: string) => request(app.getHttpServer()).get(path);
  const get = (path: string) => request(app.getHttpServer()).get(path).set('Authorization', auth);
  const post = (path: string, body?: Record<string, unknown>) =>
    request(app.getHttpServer()).post(path).set('Authorization', auth).send(body);

  it('GET /v1/me/wallets/:walletId/balance returns the wallet balance for the owner', async () => {
    await get(`/v1/me/wallets/${walletId}/balance`)
      .expect(200)
      .expect((res) => {
        expect(res.body).toMatchObject({ status: 'ready', usdcAvailable: '10', walletId });
      });
    expect(donations.balance).toHaveBeenCalledWith(USER_ID, walletId);
  });

  it('GET balance rejects a malformed wallet id with 400', async () => {
    await get('/v1/me/wallets/not-a-uuid/balance').expect(400);
    expect(donations.balance).not.toHaveBeenCalled();
  });

  it('GET balance without authorization returns 401', async () => {
    await pub('/v1/me/wallets/' + walletId + '/balance').expect(401);
  });

  it('GET /v1/me/donations returns history and total', async () => {
    await get('/v1/me/donations')
      .expect(200)
      .expect((res) => {
        expect(res.body.totalConfirmed).toBe('40');
        expect(Array.isArray(res.body.items)).toBe(true);
      });
    expect(donations.history).toHaveBeenCalledWith(USER_ID, undefined);
  });

  it('GET history rejects an invalid cursor with 400', async () => {
    await get('/v1/me/donations?cursor=bad').expect(400);
  });

  it('GET /v1/me/donations/:id/receipt returns the receipt', async () => {
    await get(`/v1/me/donations/${donationId}/receipt`)
      .expect(200)
      .expect((res) => expect(res.body).toMatchObject({ id: donationId, amount: '40' }));
    expect(donations.receipt).toHaveBeenCalledWith(USER_ID, donationId);
  });

  it('GET receipt rejects an invalid id with 400', async () => {
    await get('/v1/me/donations/nope/receipt').expect(400);
  });

  it('POST /v1/donations/preview validates and previews a donation', async () => {
    await post('/v1/donations/preview', { campaignId, address: G_ADDRESS })
      .expect(201)
      .expect((res) => expect(res.body.status).toBe('ready'));
    expect(donations.preview).toHaveBeenCalledWith(USER_ID, campaignId, G_ADDRESS);
  });

  it('POST preview rejects an invalid Stellar address with 400', async () => {
    await post('/v1/donations/preview', { campaignId, address: 'not-an-address' }).expect(400);
  });

  it('POST /v1/donations/prepare requires an idempotency key and validates the body', async () => {
    await request(app.getHttpServer())
      .post('/v1/donations/prepare')
      .set('Authorization', auth)
      .set('idempotency-key', randomUUID())
      .send({ campaignId, walletId, amount: '40' })
      .expect(201);
    expect(donations.prepare).toHaveBeenCalledTimes(1);
  });

  it('POST prepare without an idempotency key returns 400', async () => {
    await post('/v1/donations/prepare', { campaignId, walletId, amount: '40' }).expect(400);
  });

  it('POST prepare returns 401 without authorization', async () => {
    await request(app.getHttpServer())
      .post('/v1/donations/prepare')
      .set('idempotency-key', randomUUID())
      .send({ campaignId, walletId, amount: '40' })
      .expect(401);
  });

  it('POST /v1/donations/submit accepts a signed XDR and returns 202', async () => {
    await post('/v1/donations/submit', { donationId, signedXdr: BASE64_XDR })
      .expect(202)
      .expect((res) => expect(res.body.relayAccepted).toBe(true));
    expect(donations.submit).toHaveBeenCalledWith(USER_ID, { donationId }, BASE64_XDR);
  });

  it('POST submit rejects a short signed XDR with 400', async () => {
    await post('/v1/donations/submit', { donationId, signedXdr: 'abc' }).expect(400);
  });

  it('POST /v1/campaigns/:id/contributions returns 202 while pending and 200 when confirmed', async () => {
    donations.reconcile.mockReset().mockResolvedValueOnce({
      id: donationId,
      status: 'pending',
    });
    await post(`/v1/campaigns/${campaignId}/contributions`, { donationId }).expect(202);
    donations.reconcile.mockReset().mockResolvedValueOnce({
      id: donationId,
      status: 'confirmed',
    });
    await post(`/v1/campaigns/${campaignId}/contributions`, { donationId }).expect(200);
    expect(donations.reconcile).toHaveBeenCalledWith(USER_ID, campaignId, donationId);
  });

  it('POST contributions rejects an invalid campaign id with 400', async () => {
    await post('/v1/campaigns/nope/contributions', { donationId }).expect(400);
  });

  it('POST contributions without authorization returns 401', async () => {
    await request(app.getHttpServer())
      .post(`/v1/campaigns/${campaignId}/contributions`)
      .send({ donationId })
      .expect(401);
  });

  it('returns 503 when Supabase is unavailable', async () => {
    await app?.close();
    await makeApp('unavailable');
    await get(`/v1/me/wallets/${walletId}/balance`).expect(503);
    await post('/v1/donations/preview', { campaignId, address: G_ADDRESS }).expect(503);
  });
});

const CONTRACT_PLACEHOLDER = 'C' + 'A'.repeat(55);
