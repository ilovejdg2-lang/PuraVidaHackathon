import { createHash } from "node:crypto";

/**
 * Stable UUID for Auth.js provider subjects (e.g. GitHub numeric ids).
 *
 * `resq.profiles.id` remains `uuid` and still references `auth.users(id)`.
 * Auth.js issues a string provider id; we map it to UUID v5 so Neon/Postgres
 * inserts stay valid without rewriting every FK column to text.
 */
const NAMESPACE = Buffer.from("a1b2c3d4e5f6478990a1b2c3d4e5f647", "hex");

export function authjsProfileId(
  provider: string,
  providerUserId: string,
): string {
  const name = `${provider.trim().toLowerCase()}:${providerUserId.trim()}`;
  if (!provider.trim() || !providerUserId.trim()) {
    throw new Error("authjsProfileId requires provider and providerUserId");
  }
  const hash = createHash("sha1").update(NAMESPACE).update(name).digest();
  hash[6] = (hash[6]! & 0x0f) | 0x50; // version 5
  hash[8] = (hash[8]! & 0x3f) | 0x80; // RFC 4122 variant
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
