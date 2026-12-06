import { randomUUID } from 'node:crypto';
import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { EscrowController } from '../src/escrow/controller.js';
import { EscrowService } from '../src/escrow/service.js';
import { BASE64_XDR, G_ADDRESS } from './controller-test-helpers.js';

describe('EscrowController (HTTP, mocked service)', () => {
  let app: INestApplication;
  let campaignId: string;

  const escrow = {
    deploy: vi.fn(),
    fund: vi.fn(),
    sendTransaction: vi.fn(),
  };

  const deployBody = () => ({
    campaignId,
    title: 'Ayuda humanitaria',
    description: 'Descripción de la campaña',
    amount: '100',
    signer: G_ADDRESS,
    admin: G_ADDRESS,
    approver: G_ADDRESS,
    releaseSigner: G_ADDRESS,
    disputeResolver: G_ADDRESS,
    platform: G_ADDRESS,
  });

  const fundBody = () => ({
    contractId: 'C' + 'A'.repeat(55),
    signer: G_ADDRESS,
    amount: '40',
  });

  beforeEach(async () => {
    campaignId = randomUUID();
    escrow.deploy.mockReset().mockImplementation(() => ({ id: 'deploy-1' }));
    escrow.fund.mockReset().mockImplementation(() => ({ id: 'fund-1' }));
    escrow.sendTransaction.mockReset().mockImplementation(() => ({ hash: 'a'.repeat(64) }));
    const moduleRef = await Test.createTestingModule({
      controllers: [EscrowController],
      providers: [{ provide: EscrowService, useValue: escrow }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  it('POST /v1/escrow/deploy validates and deploys', async () => {
    await request(app.getHttpServer())
      .post('/v1/escrow/deploy')
      .send(deployBody())
      .expect(201)
      .expect((res) => expect(res.body).toMatchObject({ id: 'deploy-1' }));
    expect(escrow.deploy).toHaveBeenCalledTimes(1);
  });

  it('POST deploy rejects a missing field with 400', async () => {
    const body: Record<string, unknown> = { ...deployBody() };
    delete body.title;
    await request(app.getHttpServer()).post('/v1/escrow/deploy').send(body).expect(400);
    expect(escrow.deploy).not.toHaveBeenCalled();
  });

  it('POST deploy returns 409 when the campaign already has an escrow', async () => {
    escrow.deploy.mockReset().mockImplementation(() => {
      throw new ConflictException('Ya existe un escrow para esta campaña');
    });
    await request(app.getHttpServer()).post('/v1/escrow/deploy').send(deployBody()).expect(409);
  });

  it('POST /v1/escrow/fund validates and funds', async () => {
    await request(app.getHttpServer())
      .post('/v1/escrow/fund')
      .send(fundBody())
      .expect(201)
      .expect((res) => expect(res.body).toMatchObject({ id: 'fund-1' }));
    expect(escrow.fund).toHaveBeenCalledTimes(1);
  });

  it('POST fund rejects an invalid body with 400', async () => {
    await request(app.getHttpServer()).post('/v1/escrow/fund').send({ amount: 'x' }).expect(400);
  });

  it('POST /v1/escrow/send-transaction submits a signed XDR', async () => {
    await request(app.getHttpServer())
      .post('/v1/escrow/send-transaction')
      .send({ signedXdr: BASE64_XDR })
      .expect(201)
      .expect((res) => expect(res.body.hash).toHaveLength(64));
    expect(escrow.sendTransaction).toHaveBeenCalledWith(BASE64_XDR);
  });

  it('POST send-transaction rejects an invalid XDR with 400', async () => {
    await request(app.getHttpServer())
      .post('/v1/escrow/send-transaction')
      .send({ signedXdr: 'short' })
      .expect(400);
  });
});
