import { getToken } from "next-auth/jwt";
import { decodeJwt } from "jose";
import { decodeAuthJwt } from "../../../../src/auth/jwt";
import { googleWalletEnabled, googleWalletSubject, openGoogleWalletProof } from "../../../../src/auth/cavos-google";

function result(body: object, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store, private" } });
}

export async function GET(request: Request) {
  const secret = process.env.AUTH_SECRET;
  const clientId = process.env.AUTH_GOOGLE_ID;
  if (!googleWalletEnabled() || !secret || !clientId) return result({ error: "wallet_unavailable" }, 503);

  // Only accept the browser's HttpOnly session cookie, not the JSON bearer.
  const token = await getToken({
    req: { headers: { cookie: request.headers.get("cookie") ?? "" } },
    secret,
    secureCookie: process.env.NODE_ENV === "production",
    decode: async ({ token, secret: jwtSecret }) => token ? decodeAuthJwt(token, String(jwtSecret)) : null,
  });
  if (!token || token.authProvider !== "google") return result({ error: "google_sign_in_required" }, 401);
  const proof = typeof token.cavosGoogleProof === "string" ? token.cavosGoogleProof : "";
  const idToken = proof && await openGoogleWalletProof(proof, secret);
  const userId = idToken && googleWalletSubject(idToken, clientId);
  if (!idToken || !userId || userId !== token.cavosGoogleSubject)
    return result({ error: "google_sign_in_required" }, 401);
  const { iat } = decodeJwt(idToken);
  const now = Date.now() / 1000;
  return result({ idToken, recoveryEligible: typeof iat === "number" && iat <= now && now - iat < 300 }, 200);
}
