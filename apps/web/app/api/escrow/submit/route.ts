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
  const blocked = guard(request);
  if (blocked) return blocked;
  let campaignRequest = false;
  try {
    const input = object(await parseJson(request));
    const { signedXdr } = input;
    if (
      typeof signedXdr !== "string" ||
      signedXdr.length < 100 ||
      signedXdr.length > 19_000 ||
      !/^[A-Za-z0-9+/=]+$/.test(signedXdr)
    ) {
      throw new Error("El XDR firmado es inválido.");
    }
    campaignRequest = "donationId" in input;
    if (campaignRequest)
      return await submitCampaignDonation(request, input, signedXdr);
    return tw("/stellar/send-transaction", { signedXdr });
  } catch (error) {
    return campaignRequest ? donationError(error) : invalid(error);
  }
}
