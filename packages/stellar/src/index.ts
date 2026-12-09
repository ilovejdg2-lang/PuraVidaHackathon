import { Keypair, Networks, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
export type StellarSdkTypes = typeof import("@stellar/stellar-sdk");
export const isClassicAddress = (address: string) =>
  StrKey.isValidEd25519PublicKey(address);

export function testnetSignerAddress(secret: string): string {
  return Keypair.fromSecret(secret).publicKey();
}

/** Sign only an XDR prepared for this Testnet role, never an arbitrary client payload. */
export function signPreparedTestnetTransaction(
  unsignedXdr: string,
  preparedHash: string,
  roleAddress: string,
  roleSecret: string,
): string {
  const signer = Keypair.fromSecret(roleSecret);
  if (signer.publicKey() !== roleAddress) throw new Error('Signer does not match configured Testnet role');
  const transaction = TransactionBuilder.fromXDR(unsignedXdr, Networks.TESTNET);
  if (Buffer.from(transaction.hash()).toString('hex').toLowerCase() !== preparedHash.toLowerCase())
    throw new Error('Prepared Testnet transaction hash mismatch');
  transaction.sign(signer);
  const signedXdr = transaction.toXDR();
  if (!verifyPreparedTestnetTransaction(unsignedXdr, signedXdr, roleAddress, preparedHash))
    throw new Error('Role signature could not be verified');
  return signedXdr;
}

// Refuse arbitrary XDR on the API-key submit endpoint: it must be the exact
// transaction prepared for this disbursement, signed by the designated wallet.
export function verifyPreparedTestnetTransaction(
  unsignedXdr: string,
  signedXdr: string,
  signer: string,
  preparedHash: string,
): boolean {
  if (!isClassicAddress(signer)) return false;
  try {
    const unsigned = TransactionBuilder.fromXDR(unsignedXdr, Networks.TESTNET);
    const signed = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
    const hash = signed.hash();
    return Buffer.from(unsigned.hash()).equals(Buffer.from(hash)) &&
      Buffer.from(hash).toString("hex").toLowerCase() === preparedHash.toLowerCase() &&
      signed.signatures.some((signature) =>
        Keypair.fromPublicKey(signer).verify(Buffer.from(hash), Buffer.from(signature.signature.toBytes())),
      );
  } catch {
    return false;
  }
}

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
