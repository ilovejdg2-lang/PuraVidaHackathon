import { forward } from "../../../../src/escrow/proxy";
import { guardMutation } from "../../../../src/middleware";

export async function POST(request: Request) {
  const body = await request.text();
  let campaignRequest = false;
  let intent: unknown;
  try {
    const parsed: unknown = JSON.parse(body);
    campaignRequest = typeof parsed === "object" && parsed !== null && "campaignId" in parsed;
    intent = typeof parsed === "object" && parsed !== null ? (parsed as { intent?: unknown }).intent : undefined;
  } catch {
    // cuerpo inválido: se tratará como flujo demo y la API valida
  }
  const blocked = guardMutation(request, { flow: campaignRequest ? "campaign-donation" : "demo" });
  if (blocked) return blocked;
  const path = campaignRequest
    ? intent === "preview"
      ? "donations/preview"
      : "donations/prepare"
    : "escrow/fund";
  return forward(request, path, body);
}
