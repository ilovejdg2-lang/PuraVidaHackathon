import {
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, errors } from 'jose';
import { z } from 'zod';
import { SessionSubject } from './session.port.js';
import {
  SESSION_VERIFIER_CONFIG,
  type SessionVerifierConfig,
} from './session.config.js';

/**
 * Supabase auth adapter.
 *
 * Implements the SessionSubject port. The verifier config is injected (see
 * identity.module.ts) so this class is pure: no scattered process.env reads.
 * Swapping to another identity provider means adding a new adapter that also
 * implements SessionSubject — controllers and the port do not change.
 */
@Injectable()
export class SupabaseSession extends SessionSubject {
  private keys?: ReturnType<typeof createRemoteJWKSet>;

  constructor(
    @Inject(SESSION_VERIFIER_CONFIG) private readonly cfg: SessionVerifierConfig,
  ) {
    super();
  }

  async subject(header?: string): Promise<string> {
    // Extract the Bearer token, if present; missing/malformed ⇒ 401.
    const token = /^Bearer (\S+)$/i.exec(header ?? '')?.[1];
    if (!token) throw new UnauthorizedException();

    // No issuer configured ⇒ the service is not provisioned ⇒ 503.
    if (!this.cfg.issuer)
      throw new ServiceUnavailableException('Falta issuer de sesión');

    // Lazy-load the remote JWKS once from the configured issuer.
    this.keys ??= createRemoteJWKSet(
      new URL(this.cfg.issuer + '/.well-known/jwks.json'),
    );

    try {
      // Verify signature, issuer, audience and required claims from config.
      const { payload } = await jwtVerify(token, this.keys, {
        issuer: this.cfg.issuer,
        audience: this.cfg.audience,
        algorithms: this.cfg.algorithms,
        requiredClaims: this.cfg.requiredClaims,
      });
      // Require a non-anonymous authenticated subject.
      if (
        !z.uuid().safeParse(payload.sub).success ||
        payload.role !== 'authenticated' ||
        payload.is_anonymous === true
      )
        throw new UnauthorizedException();
      return payload.sub!;
    } catch (error) {
      // Network/keyset timeouts are infrastructure failures ⇒ 503; the rest
      // (bad signature, expired, wrong audience, malformed) is auth failure.
      if (error instanceof errors.JWKSTimeout || error instanceof TypeError)
        throw new ServiceUnavailableException();
      throw new UnauthorizedException();
    }
  }
}
