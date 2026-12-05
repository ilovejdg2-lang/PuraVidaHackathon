import { Keypair, StrKey } from "@stellar/stellar-sdk";
export type StellarSdkTypes = typeof import("@stellar/stellar-sdk");
export const isClassicAddress = (address: string) =>
  StrKey.isValidEd25519PublicKey(address);

export function verifyCavosMessage(
  address: string,
  message: string,
  signature: Buffer,
): boolean {
  if (!isClassicAddress(address) || signature.length !== 64) return false;
  const bytes = Buffer.from(message, "utf8");
  const prefix = Buffer.from("Cavos Signed Message:\n" + bytes.length + "\n");
  return Keypair.fromPublicKey(address).verify(
    Buffer.concat([prefix, bytes]),
    signature,
  );
}

export async function testnetAccountState(
  address: string,
): Promise<"funded" | "unfunded" | "unknown"> {
  if (!isClassicAddress(address)) return "unknown";
  try {
    const response = await fetch(
      "https://horizon-testnet.stellar.org/accounts/" + address,
      { signal: AbortSignal.timeout(3500) },
    );
    if (response.status === 404) return "unfunded";
    if (response.ok && (await response.json()).account_id === address)
      return "funded";
  } catch {
    // An unavailable Horizon cannot attest the account's existence.
  }
  return "unknown";
}

export { donationBalance, inspectDepositEnvelope, matchDepositEvent, preflightTestnetDeposit, verifyTestnetDeposit, TESTNET_USDC_ISSUER } from "./donations.js";
