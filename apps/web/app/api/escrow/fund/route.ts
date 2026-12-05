import {
  donationError,
  prepareCampaignDonation,
  previewCampaignDonation,
} from "../../../../src/escrow/campaign-donation";
import { fundPayload, type FundInput } from "../../../../src/escrow/validation";
import {
  guard,
  invalid,
  object,
  parseJson,
  tw,
} from "../../../../src/escrow/server";

export async function POST(request: Request) {
  let campaignRequest = false;
  try {
    const input = object(await parseJson(request));
    campaignRequest = "campaignId" in input;
    const blocked = guard(request, campaignRequest ? "campaign-donation" : "demo");
    if (blocked) return blocked;
    if (campaignRequest) {
      const result =
        input.intent === "preview"
          ? await previewCampaignDonation(request, input)
          : await prepareCampaignDonation(request, input);
      return Response.json(result);
    }
    const payload = fundPayload(input as FundInput);
    return tw("/escrow/single-release/v2/fund", payload);
  } catch (error) {
    return campaignRequest ? donationError(error) : invalid(error);
  }
}
