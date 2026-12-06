import type { NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import { decodeAuthJwt, encodeAuthJwt } from "./jwt";

/** Session lifetime — the JWT `exp` claim the API trusts. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/**
 * Auth.js v5 configuration.
 *
 * JWT decision: default Auth.js encrypts the session token (JWE), which a
 * stateless API cannot verify without the wrapping key. We override `encode` /
 * `decode` to issue a plain signed JWT (HS256 + `AUTH_SECRET`) that the API
 * verifies with `jose`. See evidence-authjs-github.md.
 */
export const authConfig: NextAuthConfig = {
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE },
  jwt: {
    encode: async ({ token, secret, maxAge }) => {
      if (!token) return "";
      return encodeAuthJwt(token, String(secret), maxAge ?? SESSION_MAX_AGE);
    },
    decode: async ({ token, secret }) => {
      if (!token) return null;
      return decodeAuthJwt(token, String(secret));
    },
  },
  callbacks: {
    jwt({ token, user }) {
      // Carry the provider user id as the subject (`sub`) that the API reads.
      if (user?.id) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) session.user.id = String(token.sub);
      // Embed the raw signed JWT so client code can call the REST API with
      // `Bearer <token>` (the session cookie is httpOnly, not readable in JS).
      const secret = process.env.AUTH_SECRET;
      if (secret && token) {
        try {
          session.authToken = await encodeAuthJwt(
            token,
            secret,
            SESSION_MAX_AGE,
          );
        } catch {
          /* leave authToken undefined on failure */
        }
      }
      return session;
    },
  },
  providers: [GitHub],
};
