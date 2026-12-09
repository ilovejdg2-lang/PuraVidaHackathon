import type { NextAuthConfig } from "next-auth";
import { authjsProfileId } from "@humanitarian-platform/shared";
import { decodeAuthJwt, encodeAuthJwt } from "./jwt";
import { buildAuthProviders } from "./providers";
import { googleWalletEnabled, googleWalletSubject, sealGoogleWalletProof } from "./cavos-google";

/** Session lifetime — the JWT `exp` claim the API trusts. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/**
 * Auth.js v5 configuration (proxy layer).
 *
 * IMPORTANT — same-origin requirement: the Auth.js session token is an
 * httpOnly cookie. For the browser to send it back automatically, the proxy
 * that issues it and the web app that consumes it MUST share the same origin.
 * This means `apps/proxy` must be reached via a reverse proxy under the same
 * host/path as the UI (e.g. `/api/*` → `apps/proxy`), so the cookie domain
 * matches the web app's origin. If they are served from different origins the
 * session cookie will not be attached and sign-in/session will break. This
 * wiring is infra (reverse proxy / routing) and is intentionally NOT part of
 * this auth move.
 *
 * JWT decision: default Auth.js encrypts the session token (JWE), which a
 * stateless API cannot verify without the wrapping key. We override `encode` /
 * `decode` to issue a plain signed JWT (HS256 + `AUTH_SECRET`) that the API
 * verifies with `jose`. See evidence-authjs-v2.md.
 *
 * Profile ids: OAuth provider subjects (GitHub or Google) are mapped to UUID
 * v5 so they fit `resq.profiles.id uuid references auth.users(id)` on
 * Neon/Postgres. The same email on Google vs GitHub does **not** merge
 * profiles — each provider:subject pair is a distinct identity.
 *
 * Providers are included only when both `AUTH_*_ID` and `AUTH_*_SECRET` are
 * set. The Google proof for Cavos stays sealed inside the session cookie.
 */
export const authConfig: NextAuthConfig = {
  // The browser talks to the web origin. Vercel rewrites /api/auth to this
  // process, so the Host Auth.js sees is not a fixed deployment URL.
  trustHost: true,
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE },
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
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
    async jwt({ token, user, account }) {
      // Map provider user id → stable UUID for DB + API Bearer subject.
      if (user?.id) {
        const provider = account?.provider ?? "github";
        token.sub = authjsProfileId(provider, String(user.id));
        token.providerUserId = String(user.id);
        token.authProvider = provider;
      }
      if (account) {
        delete token.cavosGoogleProof;
        delete token.cavosGoogleSubject;
        const idToken = account.provider === "google" ? account.id_token : undefined;
        const clientId = process.env.AUTH_GOOGLE_ID;
        const secret = process.env.AUTH_SECRET;
        if (googleWalletEnabled() && idToken && clientId && secret) {
          const subject = googleWalletSubject(idToken, clientId);
          if (subject && subject === account.providerAccountId) {
            token.cavosGoogleSubject = subject;
            token.cavosGoogleProof = await sealGoogleWalletProof(idToken, secret);
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) session.user.id = String(token.sub);
      if (googleWalletEnabled() && token.authProvider === "google" && typeof token.cavosGoogleSubject === "string")
        session.cavosGoogleSubject = token.cavosGoogleSubject;
      // Embed the raw signed JWT so client code can call the REST API with
      // `Bearer <token>` (the session cookie is httpOnly, not readable in JS).
      const secret = process.env.AUTH_SECRET;
      if (secret && token) {
        try {
          const apiToken = { ...token };
          delete apiToken.cavosGoogleProof;
          delete apiToken.cavosGoogleSubject;
          session.authToken = await encodeAuthJwt(apiToken, secret, SESSION_MAX_AGE);
        } catch {
          /* leave authToken undefined on failure */
        }
      }
      return session;
    },
  },
  pages: { signIn: "/cuenta" },
  providers: buildAuthProviders(),
};
