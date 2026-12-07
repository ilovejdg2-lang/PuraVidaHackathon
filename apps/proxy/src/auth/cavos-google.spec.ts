import { afterEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";
import { GET as walletToken } from "../../app/api/auth/cavos-token/route";
import { googleWalletSubject, openGoogleWalletProof, sealGoogleWalletProof } from "./cavos-google";
import { decodeAuthJwt, encodeAuthJwt } from "./jwt";

const secret = "test-only-cora-auth-key";
const clientId = "test-client";
afterEach(() => vi.unstubAllEnvs());
function idToken(audience = clientId, expiration = "10m") {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("https://accounts.google.com")
    .setAudience(audience)
    .setSubject("google-user-42")
    .setIssuedAt()
    .setExpirationTime(expiration)
    .sign(new TextEncoder().encode(secret));
}

describe("Google wallet proof", () => {
  it("keeps the original Google subject and rejects an expired or wrong-audience proof", async () => {
    expect(googleWalletSubject(await idToken(), clientId)).toBe("google-user-42");
    expect(googleWalletSubject(await idToken("another-client"), clientId)).toBeNull();
    expect(googleWalletSubject(await idToken(clientId, "-1m"), clientId)).toBeNull();
  });

  it("seals the Google proof for storage in the signed application cookie", async () => {
    const original = await idToken();
    const sealed = await sealGoogleWalletProof(original, secret);
    expect(sealed).not.toContain(original);
    expect(await openGoogleWalletProof(sealed, secret)).toBe(original);
    expect(await openGoogleWalletProof(sealed, "another-secret")).toBeNull();
  });

  it("issues a session JWT with an expiration relative to the current time", async () => {
    const token = await encodeAuthJwt({ sub: "profile" }, secret, 60);
    const decoded = await decodeAuthJwt(token, secret);
    expect(decoded?.sub).toBe("profile");
    expect(decoded?.exp).toBeGreaterThan(Date.now() / 1000);
  });

  it("serves a fresh proof to the matching Google session cookie and rejects unauthenticated requests", async () => {
    vi.stubEnv("CAVOS_USE_GOOGLE_IDENTITY", "true");
    vi.stubEnv("AUTH_SECRET", secret);
    vi.stubEnv("AUTH_GOOGLE_ID", clientId);
    const url = "http://localhost:3000/api/auth/cavos-token";
    expect((await walletToken(new Request(url))).status).toBe(401);
    const original = await idToken();
    const session = await encodeAuthJwt({
      authProvider: "google",
      cavosGoogleSubject: "google-user-42",
      cavosGoogleProof: await sealGoogleWalletProof(original, secret),
    }, secret, 60);
    const response = await walletToken(new Request(url, {
      headers: { Cookie: `authjs.session-token=${session}` },
    }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({ idToken: original, recoveryEligible: true });
    const bearer = await walletToken(new Request(url, { headers: { Authorization: `Bearer ${session}` } }));
    expect(bearer.status).toBe(401);
  });
});
