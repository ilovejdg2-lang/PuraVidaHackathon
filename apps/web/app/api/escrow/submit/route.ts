import { guard, invalid, object, parseJson, tw } from "../../../../src/escrow/server";

export async function POST(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  try {
    const { signedXdr } = object(await parseJson(request));
    if (typeof signedXdr !== "string" || signedXdr.length < 100 || signedXdr.length > 19_000 || !/^[A-Za-z0-9+/=]+$/.test(signedXdr)) {
      throw new Error("El XDR firmado es inválido.");
    }
    return tw("/stellar/send-transaction", { signedXdr });
  } catch (error) {
    return invalid(error);
  }
}
