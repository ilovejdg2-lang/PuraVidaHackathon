import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, errors } from 'jose';
import { z } from 'zod';
import { SessionSubject } from './session.port.js';
@Injectable()
export class SupabaseSession extends SessionSubject {
  private keys?: ReturnType<typeof createRemoteJWKSet>;
  async subject(header?: string): Promise<string> {
    const token = /^Bearer (\S+)$/i.exec(header ?? '')?.[1];
    if (!token) throw new UnauthorizedException();
    if (!process.env.SUPABASE_URL)
      throw new ServiceUnavailableException('Falta Supabase');
    const issuer = new URL('/auth/v1', process.env.SUPABASE_URL).href;
    this.keys ??= createRemoteJWKSet(
      new URL(issuer + '/.well-known/jwks.json'),
    );
    try {
      const { payload } = await jwtVerify(token, this.keys, {
        issuer,
        audience: 'authenticated',
        algorithms: ['ES256'],
        requiredClaims: ['sub', 'exp'],
      });
      if (
        !z.uuid().safeParse(payload.sub).success ||
        payload.role !== 'authenticated' ||
        payload.is_anonymous === true
      )
        throw new UnauthorizedException();
      return payload.sub!;
    } catch (error) {
      if (error instanceof errors.JWKSTimeout || error instanceof TypeError)
        throw new ServiceUnavailableException();
      throw new UnauthorizedException();
    }
  }
}
