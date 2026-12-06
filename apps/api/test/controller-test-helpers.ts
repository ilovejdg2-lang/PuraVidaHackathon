import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { SessionSubject } from '../src/identity/session.port.js';

/** Fixed subject the fake session returns for any well-formed Bearer token. */
export const USER_ID = '3f2d9c41-7a6e-4b5f-8c1d-2e3a4b5c6d7e';

export type SessionMode = 'ok' | 'unavailable';

/**
 * A SessionSubject double. `ok` resolves the fixed USER_ID for any Bearer
 * token and rejects missing/malformed tokens with 401; `unavailable` throws
 * 503 to exercise the service-unavailable path.
 */
export function fakeSession(mode: SessionMode = 'ok') {
  return {
    subject: vi.fn(async (header?: string) => {
      if (mode === 'unavailable') {
        throw new ServiceUnavailableException('Falta Supabase');
      }
      if (!header || !/^Bearer \S+$/i.test(header)) {
        throw new UnauthorizedException();
      }
      return USER_ID;
    }),
  };
}

export function sessionProvider(mode: SessionMode = 'ok') {
  return { provide: SessionSubject, useValue: fakeSession(mode) };
}

/** Valid classic Stellar public address for tests. */
export const G_ADDRESS = 'G' + 'A'.repeat(55);

/** Valid Soroban contract id for tests. */
export const CONTRACT_ID = 'C' + 'A'.repeat(55);

/** A base64-looking signed XDR, long enough to pass min-length validation. */
export const BASE64_XDR = Buffer.alloc(128, 'x').toString('base64');

export const TX_HASH = 'a'.repeat(64);
