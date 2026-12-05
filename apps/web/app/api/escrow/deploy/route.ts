import { deployPayload, type DeployInput } from "../../../../src/escrow/validation";
import { existingCampaign, guard, invalid, object, parseJson, tw } from "../../../../src/escrow/server";

export async function POST(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  try {
    const input = object(await parseJson(request)) as DeployInput;
    const payload = deployPayload(input);
    if (await existingCampaign(payload.engagementId, payload.roles.platform)) {
      return Response.json({ error: "Ya existe un escrow para esta campaña." }, { status: 409 });
    }
    return tw("/escrow/single-release/v2/deploy", payload);
  } catch (error) {
    return invalid(error);
  }
}
