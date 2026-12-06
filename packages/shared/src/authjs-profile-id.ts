/**
 * Stable UUID for Auth.js provider subjects (e.g. GitHub numeric ids).
 *
 * Pure JS (no `node:crypto`) so Next.js client bundles that import
 * `@humanitarian-platform/shared` still compile under webpack.
 *
 * `resq.profiles.id` remains `uuid` and still references `auth.users(id)`.
 * Auth.js issues a string provider id; we map it to UUID v5 so Neon/Postgres
 * inserts stay valid without rewriting every FK column to text.
 */
const NAMESPACE = Uint8Array.from([
  0xa1, 0xb2, 0xc3, 0xd4, 0xe5, 0xf6, 0x47, 0x89, 0x90, 0xa1, 0xb2, 0xc3, 0xd4,
  0xe5, 0xf6, 0x47,
]);

/** Minimal SHA-1 (RFC 3174) for UUID v5 — sync, browser + Node safe. */
function sha1(bytes: Uint8Array): Uint8Array {
  const words: number[] = [];
  for (let i = 0; i < bytes.length; i += 1) {
    words[i >> 2] =
      (words[i >> 2] ?? 0) | (bytes[i]! << (24 - (i % 4) * 8));
  }
  const bitLen = bytes.length * 8;
  words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
  words[(((bitLen + 64) >>> 9) << 4) + 15] = bitLen;

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  const w = new Array<number>(80);
  for (let i = 0; i < words.length; i += 16) {
    for (let t = 0; t < 16; t += 1) w[t] = words[i + t] ?? 0;
    for (let t = 16; t < 80; t += 1) {
      const n = (w[t - 3]! ^ w[t - 8]! ^ w[t - 14]! ^ w[t - 16]!) | 0;
      w[t] = ((n << 1) | (n >>> 31)) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    for (let t = 0; t < 80; t += 1) {
      let f: number;
      let k: number;
      if (t < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (t < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (t < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp =
        (((a << 5) | (a >>> 27)) + f + e + k + (w[t]! >>> 0)) >>> 0;
      e = d;
      d = c;
      c = ((b << 30) | (b >>> 2)) >>> 0;
      b = a;
      a = temp;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const out = new Uint8Array(20);
  const hs = [h0, h1, h2, h3, h4];
  for (let i = 0; i < 5; i += 1) {
    out[i * 4] = (hs[i]! >>> 24) & 0xff;
    out[i * 4 + 1] = (hs[i]! >>> 16) & 0xff;
    out[i * 4 + 2] = (hs[i]! >>> 8) & 0xff;
    out[i * 4 + 3] = hs[i]! & 0xff;
  }
  return out;
}

function toUtf8(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

export function authjsProfileId(
  provider: string,
  providerUserId: string,
): string {
  const name = `${provider.trim().toLowerCase()}:${providerUserId.trim()}`;
  if (!provider.trim() || !providerUserId.trim()) {
    throw new Error("authjsProfileId requires provider and providerUserId");
  }
  const payload = new Uint8Array(NAMESPACE.length + toUtf8(name).length);
  payload.set(NAMESPACE, 0);
  payload.set(toUtf8(name), NAMESPACE.length);
  const hash = sha1(payload);
  hash[6] = (hash[6]! & 0x0f) | 0x50; // version 5
  hash[8] = (hash[8]! & 0x3f) | 0x80; // RFC 4122 variant
  const hex = Array.from(hash.subarray(0, 16), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
