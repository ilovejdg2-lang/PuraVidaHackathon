import { fundPayload, type FundInput } from "../../../../src/escrow/validation";
import { guard, invalid, object, parseJson, tw } from "../../../../src/escrow/server";

export async function POST(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  try {
    const payload = fundPayload(object(await parseJson(request)) as FundInput);
    return tw("/escrow/single-release/v2/fund", payload);
  } catch (error) {
    return invalid(error);
  }
}
