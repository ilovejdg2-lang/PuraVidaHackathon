import { address } from "./validation";

const BASE_URL = "https://beta.api.trustlesswork.com";

export function guard(request: Request): Response | undefined {
  // This demo has no campaign/user authorization yet. Do not expose a paid API key in production.
  if (process.env.NODE_ENV !== "development") {
    return Response.json({ error: "El piloto de escrow solo está habilitado en desarrollo." }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return Response.json({ error: "Origen no autorizado." }, { status: 403 });
  }
  if (!process.env.TRUSTLESS_WORK_API_KEY) {
    return Response.json({ error: "Falta TRUSTLESS_WORK_API_KEY en el servidor." }, { status: 503 });
  }
}

export async function tw(path: string, body?: unknown): Promise<Response> {
  try {
    const result = await fetch(`${BASE_URL}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "x-api-key": process.env.TRUSTLESS_WORK_API_KEY!,
        "Content-Type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    const data: unknown = await result.json();
    return Response.json(data, { status: result.status });
  } catch {
    return Response.json({ error: "No se pudo contactar a Trustless Work." }, { status: 502 });
  }
}

export async function parseJson(request: Request): Promise<unknown> {
  const body = await request.text();
  if (body.length > 20_000) throw new Error("Solicitud demasiado grande.");
  return JSON.parse(body) as unknown;
}

export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Solicitud inválida.");
  return value as Record<string, unknown>;
}

export function invalid(error: unknown): Response {
  return Response.json({ error: error instanceof Error ? error.message : "Solicitud inválida." }, { status: 400 });
}

export async function existingCampaign(campaignId: string, platform: string): Promise<boolean> {
  address(platform);
  const params = new URLSearchParams({ engagementId: campaignId, platformId: platform, limit: "1" });
  const response = await tw(`/escrows?${params}`);
  if (!response.ok) throw new Error("No se pudo comprobar si la campaña ya tiene un escrow.");
  const result = object(await response.json());
  return Array.isArray(result.data) && result.data.length > 0;
}
