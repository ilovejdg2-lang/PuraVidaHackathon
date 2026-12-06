import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SignJWT } from 'jose';
import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthJsSession } from './session.js';
import type { SessionVerifierConfig } from './session.config.js';

const SECRET = 'test-secret-for-authjs';
const SUB = '123456'; // GitHub numeric user id as a string

function cfg(
  overrides: Partial<SessionVerifierConfig> = {},
): SessionVerifierConfig {
  return {
    issuer: '',
    audience: '',
    algorithms: ['HS256'],
    requiredClaims: ['sub', 'exp'],
    ...overrides,
  };
}

async function signToken(sub: string = SUB, secret: string = SECRET) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(secret));
}

describe('AuthJsSession (adapter real)', () => {
  const previousSecret = process.env.AUTH_SECRET;

  beforeEach(() => {
    process.env.AUTH_SECRET = SECRET;
  });

  afterEach(() => {
    if (previousSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousSecret;
  });

  it('rejects a missing authorization header with 401', async () => {
    const session = new AuthJsSession(cfg());
    await expect(session.subject()).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a malformed token with 401', async () => {
    const session = new AuthJsSession(cfg());
    await expect(session.subject('Bearer not-a-jwt')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('throws 503 when AUTH_SECRET is not configured', async () => {
    delete process.env.AUTH_SECRET;
    const session = new AuthJsSession(cfg());
    await expect(
      session.subject(`Bearer ${await signToken()}`),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('resolves subject from a valid signed token', async () => {
    const session = new AuthJsSession(cfg());
    await expect(
      session.subject(`Bearer ${await signToken(SUB)}`),
    ).resolves.toBe(SUB);
  });

  it('rejects a token signed with a different secret', async () => {
    const session = new AuthJsSession(cfg());
    const token = await signToken(SUB, 'another-secret');
    await expect(session.subject(`Bearer ${token}`)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a token with an empty subject', async () => {
    const session = new AuthJsSession(cfg());
    const token = await signToken('');
    await expect(session.subject(`Bearer ${token}`)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects an expired token', async () => {
    const session = new AuthJsSession(cfg());
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(SUB)
      .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
      .sign(new TextEncoder().encode(SECRET));
    await expect(session.subject(`Bearer ${token}`)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
