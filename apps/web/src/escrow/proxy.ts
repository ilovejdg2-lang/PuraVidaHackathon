import { guard } from "./guard";
import { apiBase } from "../lib/api-config";

export { guard };

/**
 * Forward a POST to the NestJS API. The web app never touches the database,
 * Stellar, or Trustless Work directly — the API owns that logic.
 */
export async function forward(request: Request, path: string, body?: string): Promise<Response> {
  const text = body ?? (await request.text());
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const authorization = request.headers.get("authorization");
  if (authorization) headers.Authorization = authorization;
  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  const response = await fetch(`${apiBase()}/${path}`, {
    method: "POST",
    headers,
    body: text,
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  return Response.json(data, { status: response.status });
}
