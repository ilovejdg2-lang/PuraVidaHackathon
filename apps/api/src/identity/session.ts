import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { jwtVerify } from 'jose';

const bearer = /^Bearer (\S+)$/i;

/**
 * Verifies Auth.js (NextAuth v5) JWT sessions for every authenticated route.
 *
 * Decision (see `.agents/worktrees/authjs-github/evidence-authjs-github.md`):
 * Auth.js defaults to an *encrypted* session token (JWE) on the cookie, which
 * a stateless API cannot verify without the wrapping key. For this migration we
 * configure Auth.js with a custom `encode`/`decode` pair that issues a plain
 * signed JWT (HS256, shared `AUTH_SECRET`) — see `apps/web/src/auth/jwt.ts`.
 * This service verifies that same token with `jose` using only `AUTH_SECRET`,
 * so no remote JWKS fetch is needed.
 *
 * The subject (`sub`) is the provider user id (e.g. a GitHub numeric id as a
 * string). Profile ids in the DB are text keys, so we accept any non-empty
 * subject; the UUID constraint that applied to Supabase `sub` claims no longer
 * holds.
 */
@Injectable()
export class AuthJsSession {
  async subject(header?: string): Promise<string> {
    const token = bearer.exec(header ?? '')?.[1];
    if (!token) throw new UnauthorizedException();
    const secret = process.env.AUTH_SECRET;
    if (!secret) throw new ServiceUnavailableException('Falta AUTH_SECRET');
    try {
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(secret),
        { algorithms: ['HS256'], requiredClaims: ['sub', 'exp'] },
      );
      const subject =
        typeof payload.sub === 'string' && payload.sub.length > 0
          ? payload.sub
          : null;
      if (!subject) throw new UnauthorizedException();
      return subject;
    } catch {
      // Any verification failure (bad signature, expired, malformed) is an
      // authentication failure — never a 5xx.
      throw new UnauthorizedException();
    }
  }
}
