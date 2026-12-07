import { guard } from "./guard";
import { logRequest } from "../logging";

export { guard };

/**
 * Capa Proxy (apps/proxy): forward delgado hacia Nest. Sin lógica de negocio.
 * La URL base se resuelve aquí (server-side), no en el navegador.
 */
const API_BASE =
  process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Forward a POST to the NestJS API. The proxy never touches the database,
 * Stellar, or Trustless Work directly — Nest owns that logic.
 */
export async function forward(request: Request, path: string, body?: string): Promise<Response> {
  const text = body ?? (await request.text());
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const authorization = request.headers.get("authorization");
  if (authorization) headers.Authorization = authorization;
  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  const startedAt = performance.now();
  const response = await fetch(`${API_BASE}/v1/${path}`, {
    method: "POST",
    headers,
    body: text,
    cache: "no-store",
  });
  const durationMs = Math.round(performance.now() - startedAt);
  logRequest({ method: "POST", path: `/v1/${path}`, status: response.status, durationMs });
  const data = await response.json().catch(() => null);
  return Response.json(data, { status: response.status });
}
