import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseSession } from './session.js';
import type { SessionVerifierConfig } from './session.config.js';

const ISSUER = 'https://example.supabase.co/auth/v1';
const SUB = '3f2d9c41-7a6e-4b5f-8c1d-2e3a4b5c6d7e';

let keys: Awaited<ReturnType<typeof makeKeys>>;

async function makeKeys() {
  const { privateKey, publicKey } = await generateKeyPair('ES256');
  const jwk = await exportJWK(publicKey);
  jwk.use = 'sig';
  jwk.kid = 'test-kid';
  jwk.alg = 'ES256';
  return { privateKey, jwks: { keys: [jwk] } };
}

async function signToken() {
  if (!keys) keys = await makeKeys();
  return new SignJWT({ role: 'authenticated' })
    .setProtectedHeader({ alg: 'ES256', kid: 'test-kid' })
    .setSubject(SUB)
    .setIssuer(ISSUER)
    .setAudience('authenticated')
    .setExpirationTime('1h')
    .sign(keys.privateKey);
}

function cfg(
  overrides: Partial<SessionVerifierConfig> = {},
): SessionVerifierConfig {
  return {
    issuer: ISSUER,
    audience: 'authenticated',
    algorithms: ['ES256'],
    requiredClaims: ['sub', 'exp'],
    ...overrides,
  };
}

function stubJwksFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => keys.jwks,
    })),
  );
}

describe('SupabaseSession (adapter real)', () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousFetch = globalThis.fetch;

  beforeEach(async () => {
    keys = await makeKeys();
    process.env.SUPABASE_URL = 'https://example.supabase.co';
  });

  afterEach(() => {
    delete process.env.SUPABASE_URL;
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousFetch !== undefined) vi.unstubAllGlobals();
  });

  it('rejects a missing authorization header with 401', async () => {
    const session = new SupabaseSession(cfg());
    await expect(session.subject()).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a malformed token with 401', async () => {
    const session = new SupabaseSession(cfg());
    await expect(session.subject('Bearer not-a-jwt')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws 503 when no issuer is configured', async () => {
    const session = new SupabaseSession(cfg({ issuer: '' }));
    await expect(session.subject(`Bearer ${await signToken()}`)).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('throws 503 when the JWKS endpoint fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('network error');
      }),
    );
    const session = new SupabaseSession(cfg());
    await expect(session.subject(`Bearer ${await signToken()}`)).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it.each([SUB, '9c1e2a33-4b5f-6c7d-8e9f-0a1b2c3d4e5f'])(
    'resolves subject %s from a valid signed token',
    async (subject) => {
      stubJwksFetch();
      const token = await new SignJWT({ role: 'authenticated' })
        .setProtectedHeader({ alg: 'ES256', kid: 'test-kid' })
        .setSubject(subject)
        .setIssuer(ISSUER)
        .setAudience('authenticated')
        .setExpirationTime('1h')
        .sign(keys.privateKey);
      const session = new SupabaseSession(cfg());
      await expect(session.subject(`Bearer ${token}`)).resolves.toBe(subject);
    },
  );

  it('rejects a token signed for another issuer', async () => {
    stubJwksFetch();
    const token = await new SignJWT({ role: 'authenticated' })
      .setProtectedHeader({ alg: 'ES256', kid: 'test-kid' })
      .setSubject(SUB)
      .setIssuer('https://evil.example/auth/v1')
      .setAudience('authenticated')
      .setExpirationTime('1h')
      .sign(keys.privateKey);
    const session = new SupabaseSession(cfg());
    await expect(session.subject(`Bearer ${token}`)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
