import {
  donationError,
  submitCampaignDonation,
} from "../../../../src/escrow/campaign-donation";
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
    campaignRequest = "donationId" in input;
    const blocked = guard(request, campaignRequest ? "campaign-donation" : "demo");
    if (blocked) return blocked;
    const { signedXdr } = input;
    if (
      typeof signedXdr !== "string" ||
      signedXdr.length < 100 ||
      signedXdr.length > 19_000 ||
      !/^[A-Za-z0-9+/=]+$/.test(signedXdr)
    ) {
      throw new Error("El XDR firmado es inválido.");
    }
    if (campaignRequest)
      return await submitCampaignDonation(request, input, signedXdr);
    return tw("/stellar/send-transaction", { signedXdr });
  } catch (error) {
    return campaignRequest ? donationError(error) : invalid(error);
  }
}
