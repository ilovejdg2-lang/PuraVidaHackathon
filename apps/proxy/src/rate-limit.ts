/**
 * Minimal in-memory fixed-window rate limiter for mutating proxy routes.
 * Intentionally dependency-free and single-process: the proxy is a thin
 * stateless forwarder, so a per-instance bucket is enough to blunt abuse.
 * If the proxy is ever scaled out, swap this for a shared store (e.g. Redis).
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Number of requests allowed per window (default 100). */
function limit(): number {
  const raw = Number(process.env.PROXY_RATE_LIMIT);
  return Number.isFinite(raw) && raw > 0 ? raw : 100;
}

/** Window length in ms (default 60s). */
function windowMs(): number {
  const raw = Number(process.env.PROXY_RATE_LIMIT_WINDOW_MS);
  return Number.isFinite(raw) && raw > 0 ? raw : 60_000;
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

export function rateLimit(request: Request): Response | undefined {
  const key = `${clientIp(request)}:${new URL(request.url).pathname}`;
  const now = Date.now();

  let bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs() };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  if (bucket.count > limit()) {
    return Response.json({ error: "Demasiadas solicitudes." }, { status: 429 });
  }
}

/** Test hook: clear all buckets between test cases. */
export function resetRateLimits(): void {
  buckets.clear();
}
