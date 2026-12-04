import { randomUUID, createPrivateKey, sign } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import type { AddressInfo } from 'node:net';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { SignJWT, generateKeyPair, exportJWK } from 'jose';
import pg from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { IdentityService } from '../src/identity/service.js';
import { IdentityDatabase } from '../src/identity/database.js';

// A disposable, empty database in a disposable cluster is required. Provisioning
// intentionally fails if the fixture schemas or roles already exist.
describe.skipIf(!process.env.IDENTITY_TEST_DATABASE_URL)(
  'Identity against PostgreSQL and a real ES256 JWKS endpoint',
  () => {
    const ids = Array.from({ length: 5 }, () => randomUUID());
    const [admin, authority, ngo, shelter, supplier] = ids;
    const actors = {
      ADMIN: admin,
      AUTHORITY: authority,
      NGO: ngo,
      SHELTER: shelter,
      SUPPLIER: supplier,
    };
    const org = (i: number) => '6bab3474-f600-4000-8000-00000000000' + i;
    let owner: pg.Client,
      app: INestApplication,
      jwks: Server,
      service: IdentityService,
      db: IdentityDatabase;
    let token: (
      id: string,
      aud?: string,
      exp?: number,
      issuer?: string,
    ) => Promise<string>;
    const provision = (mode: string) =>
      execFileSync(process.execPath, ['scripts/provision.mjs', mode], {
        env: {
          ...process.env,
          PROVISION_DATABASE_URL: process.env.IDENTITY_TEST_DATABASE_URL,
          ...Object.fromEntries(
            Object.entries(actors).map(([key, id]) => [
              'RESQ_' + key + '_ID',
              id,
            ]),
          ),
        },
      });
    beforeAll(async () => {
      const url = new URL(process.env.IDENTITY_TEST_DATABASE_URL!);
      owner = new pg.Client({ connectionString: url.href });
      await owner.connect();
      await owner.query(
        'create schema auth;create table auth.users(id uuid primary key)',
      );
      await owner.query(
        await readFile(
          new URL(
            '../../../supabase/migrations/202612030001_identity.sql',
            import.meta.url,
          ),
          'utf8',
        ),
      );
      const pw = randomUUID();
      await owner.query(
        "create role resq_test_login login password '" +
          pw +
          "' in role resq_api",
      );
      url.username = 'resq_test_login';
      url.password = pw;
      process.env.DATABASE_URL = url.href;
      process.env.WALLET_DOMAIN = 'resq.test';
      await owner.query('insert into auth.users select unnest($1::uuid[])', [
        ids,
      ]);
      const keys = await generateKeyPair('ES256');
      const key = {
        ...(await exportJWK(keys.publicKey)),
        kid: 'test',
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
      token = (
        id,
        aud = 'authenticated',
        exp = Math.floor(Date.now() / 1000) + 120,
        issuer = process.env.SUPABASE_URL + '/auth/v1',
      ) =>
        new SignJWT({ role: 'authenticated' })
          .setProtectedHeader({ alg: 'ES256', kid: 'test' })
          .setSubject(id)
          .setAudience(aud)
          .setIssuer(issuer)
          .setExpirationTime(exp)
          .sign(keys.privateKey);
      const module = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      app = module.createNestApplication();
      await app.init();
      service = app.get(IdentityService);
      db = app.get(IdentityDatabase);
    });
    afterAll(async () => {
      await app?.close();
      jwks?.close();
      await owner?.end();
    });
    const me = async (jwt: string) =>
      request(app.getHttpServer())
        .get('/v1/me')
        .set('Authorization', 'Bearer ' + jwt);
    it('Given concurrent first sessions, then one profile exists and invalid JWTs fail', async () => {
      const jwt = await token(admin);
      expect(
        (await Promise.all([me(jwt), me(jwt)])).map((r) => r.status),
      ).toEqual([200, 200]);
      expect((await owner.query('select * from resq.profiles')).rowCount).toBe(
        1,
      );
      await expect(
        db.transaction((client) =>
          client.query(
            'update resq.profiles set platform_admin=true where id=$1',
            [admin],
          ),
        ),
      ).rejects.toMatchObject({ code: '42501' });
      const parts = jwt.split('.');
      parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
      expect((await me(parts.join('.'))).status).toBe(401);
      expect(
        (
          await request(app.getHttpServer())
            .post('/v1/me/wallets/challenges')
            .set('Authorization', 'Bearer ' + jwt)
            .send({ address: 'G'.repeat(56), network: 'mainnet' })
        ).status,
      ).toBe(400);
      for (const wrong of [
        await token(admin, 'other'),
        await token(admin, 'authenticated', 1),
        await token(admin, 'authenticated', undefined, 'https://other.invalid'),
      ])
        expect((await me(wrong)).status).toBe(401);
    });
    it('Given seeded demo twice, then the verified directory stays unique and cross-organization delivery fails', async () => {
      provision('bootstrap');
      provision('demo');
      provision('demo');
      expect(await service.directory(true)).toHaveLength(1);
      expect((await service.directory(false)).length).toBe(4);
      const scope = {
        reportingOrg: org(2),
        responsibleOrg: org(1),
        supplierOrg: org(3),
        receivingOrg: org(2),
        deliveryAuthor: supplier,
      };
      await db.transaction(async (client) => {
        await service.requireAccess(
          client,
          shelter,
          org(2),
          'reportNeed',
          scope,
        );
        await service.requireAccess(client, supplier, org(3), 'deliver', scope);
        await service.requireAccess(client, shelter, org(2), 'receive', scope);
        await service.requireAccess(client, ngo, org(1), 'approve', scope);
      });
      await expect(
        db.transaction((c) =>
          service.requireAccess(c, ngo, org(3), 'deliver', scope),
        ),
      ).rejects.toThrow();
      await service.administer(admin, 'doble membresía', {
        op: 'member',
        org: org(1),
        user: supplier,
        role: 'operator',
        active: true,
      });
      await expect(
        db.transaction((c) =>
          service.requireAccess(c, supplier, org(1), 'approve', scope),
        ),
      ).rejects.toThrow();
      await expect(
        service.administer(supplier, 'autoasignación', {
          op: 'status',
          org: org(1),
          status: 'verified',
        }),
      ).rejects.toThrow();
    });
    it('Given concurrent claims, then one owns the wallet, replay fails and revocation disables designation', async () => {
      const address =
        'GA5WUJ54Z23KILLCUOUNAKTPBVZWKMQVO4O6EQ5GHLAERIMLLHNCSKYH';
      const key = createPrivateKey({
        key: Buffer.concat([
          Buffer.from('302e020100300506032b657004220420', 'hex'),
          Buffer.alloc(32),
        ]),
        format: 'der',
        type: 'pkcs8',
      });
      const prove = async (user: string) => {
        const c = await service.challenge(user, address),
          msg = Buffer.from(c.message);
        const signature = sign(
          null,
          Buffer.concat([
            Buffer.from('Cavos Signed Message:\n' + msg.length + '\n'),
            msg,
          ]),
          key,
        ).toString('base64');
        return { user, id: c.id, signature };
      };
      const claims = await Promise.all([prove(ngo), prove(supplier)]);
      await expect(
        service.verify(shelter, claims[0].id, claims[0].signature),
      ).rejects.toThrow();
      const result = await Promise.allSettled(
        claims.map((p) => service.verify(p.user, p.id, p.signature)),
      );
      expect(result.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const idx = result.findIndex((r) => r.status === 'fulfilled'),
        p = claims[idx];
      await expect(service.verify(p.user, p.id, p.signature)).rejects.toThrow();
      const expired = await prove(p.user);
      await owner.query(
        "update resq.challenges set expires_at=now()-interval '1 second' where id=$1",
        [expired.id],
      );
      await expect(
        service.verify(p.user, expired.id, expired.signature),
      ).rejects.toThrow();
      const organization = idx === 0 ? org(1) : org(3);
      const wallet = (await service.me(p.user)).wallets[0];
      await service.administer(admin, 'designación', {
        op: 'designate',
        org: organization,
        user: p.user,
        wallet: wallet.id,
      });
      const horizon = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(new Response(null, { status: 404 }));
      try {
        expect(
          (await service.designatedWallet(organization, p.user, 'testnet'))
            .accountState,
        ).toBe('unfunded');
      } finally {
        horizon.mockRestore();
      }
      await service.administer(admin, 'revocación', {
        op: 'member',
        org: organization,
        user: p.user,
        role: 'operator',
        active: false,
      });
      await expect(
        service.designatedWallet(organization, p.user, 'testnet'),
      ).rejects.toThrow();
    });
    it('Given audit failure, then a suspension rolls back; a successful suspension takes effect immediately', async () => {
      await owner.query('revoke insert on resq.audit from resq_api');
      await expect(
        service.administer(admin, 'prueba', {
          op: 'status',
          org: org(3),
          status: 'suspended',
        }),
      ).rejects.toThrow();
      expect(await service.directory(true)).toHaveLength(1);
      await owner.query('grant insert on resq.audit to resq_api');
      await service.administer(admin, 'prueba', {
        op: 'status',
        org: org(3),
        status: 'suspended',
      });
      expect(await service.directory(true)).toHaveLength(0);
      const jwt = await token(supplier);
      await service.administer(admin, 'prueba', {
        op: 'profile',
        user: supplier,
        active: false,
      });
      expect((await me(jwt)).status).toBe(403);
    });
  },
);
