import { createHmac } from "node:crypto";
import { CompactEncrypt, compactDecrypt, decodeJwt } from "jose";

const issuer = "https://accounts.google.com";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function key(secret: string) {
  return createHmac("sha256", secret).update("cora:cavos:google-proof:v1").digest();
}

export function googleWalletSubject(idToken: string, clientId: string) {
  try {
    const { iss, aud, sub, exp } = decodeJwt(idToken);
    if (iss === issuer && aud === clientId && typeof sub === "string" &&
        sub.length > 0 && typeof exp === "number" && exp > Date.now() / 1000) return sub;
  } catch {
    return null;
  }
  return null;
}

export function sealGoogleWalletProof(idToken: string, secret: string) {
  return new CompactEncrypt(encoder.encode(idToken))
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .encrypt(key(secret));
}

export async function openGoogleWalletProof(proof: string, secret: string) {
  try {
    const { plaintext } = await compactDecrypt(proof, key(secret), {
      keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"],
    });
    return decoder.decode(plaintext);
  } catch {
    return null;
  }
}

export const googleWalletEnabled = () => process.env.CAVOS_USE_GOOGLE_IDENTITY === "true";
