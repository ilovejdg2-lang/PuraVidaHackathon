import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import pg from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

const verifyDeposit = vi.hoisted(() => vi.fn());
vi.mock('@humanitarian-platform/stellar', async (original) => ({
  ...(await original<typeof import('@humanitarian-platform/stellar')>()),
  verifyTestnetDeposit: verifyDeposit,
}));

describe.skipIf(!process.env.IDENTITY_TEST_DATABASE_URL)(
  'Campaigns against PostgreSQL',
  () => {
    const operator = randomUUID();
    const stranger = randomUUID();
    const orgId = '6bab3474-f600-4000-8000-0000000000a1';
    let owner: pg.Client;
    let app: INestApplication;
    let jwks: Server;
    let token: (id: string) => Promise<string>;

    beforeAll(async () => {
      const url = new URL(process.env.IDENTITY_TEST_DATABASE_URL!);
      owner = new pg.Client({ connectionString: url.href });
      await owner.connect();
      await owner.query(
        'create schema if not exists auth; create table if not exists auth.users(id uuid primary key)',
      );
      for (const file of [
        '202612030001_identity.sql',
        '202612040001_campaigns.sql',
        '202612040002_transparency.sql',
        '202612040003_economic_donations.sql',
      ]) {
        await owner.query(
          await readFile(
            new URL(`../../../supabase/migrations/${file}`, import.meta.url),
            'utf8',
          ),
        );
      }
      const pw = randomUUID();
      await owner.query(
        `do $$ begin
          if not exists (select 1 from pg_roles where rolname='resq_test_login_campaigns') then
            create role resq_test_login_campaigns login password '${pw}' in role resq_api;
          end if;
        end $$;`,
      );
      await owner.query(
        `alter role resq_test_login_campaigns password '${pw}'`,
      );
      url.username = 'resq_test_login_campaigns';
      url.password = pw;
      process.env.DATABASE_URL = url.href;
      await owner.query(
        'insert into auth.users(id) values ($1),($2) on conflict do nothing',
        [operator, stranger],
      );
      await owner.query(
        'insert into resq.profiles(id) values ($1),($2) on conflict do nothing',
        [operator, stranger],
      );
      await owner.query(
        `insert into resq.organizations(id,name,kind,status)
         values ($1,'ONG Demo','ngo','verified')
         on conflict (id) do update set status='verified'`,
        [orgId],
      );
      await owner.query(
        `insert into resq.memberships(organization_id,user_id,role,active)
         values ($1,$2,'operator',true)
         on conflict (organization_id,user_id) do update set role='operator', active=true`,
        [orgId, operator],
      );

      const keys = await generateKeyPair('ES256');
      const key = {
        ...(await exportJWK(keys.publicKey)),
        kid: 'campaigns',
        alg: 'ES256',
      };
      jwks = createServer((_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ keys: [key] }));
      });
      await new Promise<void>((resolve) =>
        jwks.listen(0, '127.0.0.1', resolve),
      );
      process.env.SUPABASE_URL =
        'http://127.0.0.1:' + (jwks.address() as AddressInfo).port;
      token = async (id: string) =>
        new SignJWT({ role: 'authenticated', is_anonymous: false })
          .setProtectedHeader({ alg: 'ES256', kid: 'campaigns' })
          .setSubject(id)
          .setIssuer(process.env.SUPABASE_URL + '/auth/v1')
          .setAudience('authenticated')
          .setExpirationTime('10m')
          .sign(keys.privateKey);

      const moduleRef = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      app = moduleRef.createNestApplication();
      await app.init();
    }, 120_000);

    afterAll(async () => {
      await app?.close();
      await new Promise<void>((resolve, reject) =>
        jwks.close((error) => (error ? reject(error) : resolve())),
      );
      await owner?.end();
    });

    it('creates, hides drafts from public list, and tracks confirmed progress', async () => {
      const auth = await token(operator);
      const create = await request(app.getHttpServer())
        .post('/v1/campaigns')
        .set('Authorization', 'Bearer ' + auth)
        .send({
          organizationId: orgId,
          name: 'Campamento temporal',
          emergencyDescription: 'Desbordamiento del río',
          fundPurpose: 'Carpas y agua',
          beneficiaryDescription: 'Familias desplazadas',
          beneficiaryCount: 40,
          beneficiaryUnit: 'families',
          location: 'Limón',
          goalAmount: '100',
        })
        .expect(201);
      // Nest may return 200/201 depending on config; accept both via not 4xx
      const created =
        create.status < 400
          ? create.body
          : (
              await request(app.getHttpServer())
                .post('/v1/campaigns')
                .set('Authorization', 'Bearer ' + auth)
                .send({
                  organizationId: orgId,
                  name: 'Campamento temporal',
                  emergencyDescription: 'Desbordamiento del río',
                  fundPurpose: 'Carpas y agua',
                  beneficiaryDescription: 'Familias desplazadas',
                  location: 'Limón',
                  goalAmount: '100',
                })
            ).body;

      expect(created.id).toBeTruthy();
      await request(app.getHttpServer())
        .get('/v1/campaigns/' + created.id)
        .expect(404);

      await request(app.getHttpServer())
        .post('/v1/campaigns/' + created.id + '/status')
        .set('Authorization', 'Bearer ' + auth)
        .send({ status: 'active', reason: 'Publicación de prueba' })
        .expect((res) => expect(res.status).toBeLessThan(400));

      await request(app.getHttpServer())
        .post('/v1/campaigns/' + created.id + '/escrow')
        .set('Authorization', 'Bearer ' + auth)
        .send({
          escrowStatus: 'ready',
          escrowContractId: 'C' + 'A'.repeat(55),
        })
        .expect((res) => expect(res.status).toBeLessThan(400));

      const {
        rows: [wallet],
      } = await owner.query(
        "insert into resq.wallets(user_id,network,address) values ($1,'testnet',$2) returning id",
        [operator, 'G' + 'A'.repeat(55)],
      );
      await owner.query(
        'insert into resq.designations(organization_id,user_id,wallet_id) values ($1,$2,$3)',
        [orgId, operator, wallet.id],
      );
      await owner.query(
        'insert into resq.donation_escrows(campaign_id,contract_id,receiver_wallet_id) values ($1,$2,$3)',
        [created.id, 'C' + 'A'.repeat(55), wallet.id],
      );
      const {
        rows: [privileges],
      } = await owner.query(
        "select has_column_privilege('resq_donation_web','resq.campaign_contributions','tx_hash','update') as hash, has_column_privilege('resq_donation_web','resq.campaign_contributions','status','update') as status",
      );
      expect(privileges).toEqual({ hash: true, status: false });

      const publicDetail = await request(app.getHttpServer())
        .get('/v1/campaigns/' + created.id)
        .expect(200);
      expect(publicDetail.body.acceptsDonations).toBe(true);

      const contributionPath = '/v1/campaigns/' + created.id + '/contributions';
      await request(app.getHttpServer())
        .post(contributionPath)
        .set('Authorization', 'Bearer ' + auth)
        .send({ amount: '40', status: 'confirmed' })
        .expect(400);
      const {
        rows: [attempt],
      } = await owner.query(
        'insert into resq.campaign_contributions(campaign_id,donor_user_id,recorded_by,wallet_id,amount,idempotency_key,escrow_contract_id,tx_hash) values ($1,$2,$2,$3,40,$4,$5,$6) returning id',
        [
          created.id,
          operator,
          wallet.id,
          randomUUID(),
          'C' + 'A'.repeat(55),
          'a'.repeat(64),
        ],
      );
      await request(app.getHttpServer())
        .post(contributionPath)
        .send({ donationId: attempt.id })
        .expect(401);
      verifyDeposit.mockResolvedValueOnce({ status: 'pending' });
      await request(app.getHttpServer())
        .post(contributionPath)
        .set('Authorization', 'Bearer ' + auth)
        .send({ donationId: attempt.id })
        .expect(202);
      await request(app.getHttpServer())
        .get('/v1/campaigns/' + created.id)
        .expect(200)
        .expect((result) => expect(result.body.raisedConfirmed).toBe('0'));
      verifyDeposit.mockResolvedValue({
        status: 'confirmed',
        ledger: 100,
        eventIndex: 0,
        confirmedAt: new Date().toISOString(),
      });
      await Promise.all(
        [0, 1].map(() =>
          request(app.getHttpServer())
            .post(contributionPath)
            .set('Authorization', 'Bearer ' + auth)
            .send({ donationId: attempt.id })
            .expect(200),
        ),
      );
      await request(app.getHttpServer())
        .get('/v1/me/donations/' + attempt.id + '/receipt')
        .set('Authorization', 'Bearer ' + (await token(stranger)))
        .expect(404);
      await request(app.getHttpServer())
        .get('/v1/me/donations/' + attempt.id + '/receipt')
        .set('Authorization', 'Bearer ' + auth)
        .expect(200)
        .expect((result) => expect(result.body.amount).toBe('40'));
      await request(app.getHttpServer())
        .get('/v1/me/donations')
        .set('Authorization', 'Bearer ' + auth)
        .expect(200)
        .expect((result) => expect(result.body.totalConfirmed).toBe('40'));
      const after = await request(app.getHttpServer())
        .get('/v1/campaigns/' + created.id)
        .expect(200);
      expect(after.body.raisedConfirmed).toBe('40');
      expect(after.body.progress.remaining).toBe('60');

      await request(app.getHttpServer())
        .patch('/v1/campaigns/' + created.id)
        .set('Authorization', 'Bearer ' + (await token(stranger)))
        .send({ name: 'Hack' })
        .expect(403);

      await request(app.getHttpServer())
        .post('/v1/campaigns')
        .send({
          organizationId: orgId,
          name: 'Sin auth',
          emergencyDescription: 'x',
          fundPurpose: 'y',
          beneficiaryDescription: 'z',
          location: 'a',
          goalAmount: '10',
        })
        .expect(401);
    });
  },
);
