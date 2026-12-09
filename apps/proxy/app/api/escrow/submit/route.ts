import { forward } from "../../../../src/escrow/proxy";
import { guardMutation } from "../../../../src/middleware";

export async function POST(request: Request) {
  const body = await request.text();
  let campaignRequest = false;
  try {
    const parsed: unknown = JSON.parse(body);
    campaignRequest = typeof parsed === "object" && parsed !== null && "donationId" in parsed;
  } catch {
    // cuerpo inválido: se tratará como flujo demo y la API valida
  }
  const blocked = guardMutation(request, { flow: campaignRequest ? "campaign-donation" : "demo" });
  if (blocked) return blocked;
  const path = campaignRequest ? "donations/submit" : "escrow/send-transaction";
  return forward(request, path, body);
}
