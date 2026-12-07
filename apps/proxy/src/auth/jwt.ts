import { SignJWT, jwtVerify } from "jose";
import type { JWT } from "next-auth/jwt";

/**
 * Custom Auth.js JWT codec.
 *
 * Auth.js defaults to an *encrypted* session token (JWE). A stateless API
 * cannot verify JWE without the wrapping key, so we override Auth.js
 * `encode` / `decode` (see `auth.config.ts`) to issue a plain signed JWT —
 * HS256 with the shared `AUTH_SECRET` — that the API verifies with `jose`
 * (see `apps/api/src/identity/session.ts`).
 *
 * Moved from `apps/web/src/auth/jwt.ts` to this proxy layer so the Auth.js
 * session token is issued by the reverse-proxy origin (same-origin cookie).
 */
const ALG = "HS256";
const encoder = new TextEncoder();

/** Issue a signed (HS256) JWT using the given secret. */
export async function encodeAuthJwt(
  token: JWT,
  secret: string,
  maxAge: number,
): Promise<string> {
  return new SignJWT(token)
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(`${Math.floor(maxAge)}s`)
    .sign(encoder.encode(secret));
}

/** Verify an Auth.js JWT and return its payload (null if invalid). */
export async function decodeAuthJwt(
  token: string,
  secret: string,
): Promise<JWT | null> {
  try {
    const { payload } = await jwtVerify(token, encoder.encode(secret), {
      algorithms: [ALG],
    });
    return payload as JWT;
  } catch {
    return null;
  }
}
