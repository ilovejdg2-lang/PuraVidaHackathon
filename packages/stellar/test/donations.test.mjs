import assert from "node:assert/strict";
import test from "node:test";
import {
  Account,
  Address,
  Asset,
  Contract,
  FeeBumpTransaction,
  Keypair,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  xdr,
} from "@stellar/stellar-sdk";
import {
  inspectDepositEnvelope,
  matchDepositEvent,
  TESTNET_USDC_ISSUER,
  verifyTestnetDeposit,
} from "../dist/index.js";

const donor = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 4));
const sponsor = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 5));
const contract = StrKey.encodeContract(Buffer.alloc(32, 7));
const wrongContract = StrKey.encodeContract(Buffer.alloc(32, 8));
const usdc = new Asset("USDC", TESTNET_USDC_ISSUER).contractId(
  Networks.TESTNET,
);
const expected = {
  address: donor.publicKey(),
  contractId: contract,
  amount: "100.0000001",
};
const amount = 1000000001n;

function transfer({
  from = donor.publicKey(),
  to = contract,
  token = usdc,
  value = amount,
  wrapped = false,
} = {}) {
  const val = nativeToScVal(value, { type: "i128" });
  return new xdr.ContractEvent({
    ext: xdr.ExtensionPoint.v0(),
    contractId: new xdr.ContractId(StrKey.decodeContract(token)),
    type: xdr.ContractEventType.contract,
    body: xdr.ContractEventBody.v0(
      new xdr.ContractEventV0({
        topics: [
          xdr.ScVal.scvSymbol("transfer"),
          Address.fromString(from).toScVal(),
          Address.fromString(to).toScVal(),
        ],
        data: wrapped
          ? xdr.ScVal.scvMap([
              new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("amount"), val }),
            ])
          : val,
      }),
    ),
  }).toXDR("base64");
}

function envelope(networkPassphrase = Networks.TESTNET) {
  const account = new Account(donor.publicKey(), "21");
  const tx = new TransactionBuilder(account, { fee: "100", networkPassphrase })
    .addOperation(
      new Contract(contract).call(
        "fund_escrow",
        Address.fromString(donor.publicKey()).toScVal(),
        nativeToScVal(amount, { type: "i128" }),
      ),
    )
    .setTimeout(120)
    .build();
  tx.sign(donor);
  return tx;
}

test("reconoce solo el depósito exacto y admite la representación estructurada del importe", () => {
  assert.equal(matchDepositEvent([transfer()], expected), 0);
  assert.equal(matchDepositEvent([transfer({ wrapped: true })], expected), 0);
  assert.equal(
    matchDepositEvent([transfer({ from: sponsor.publicKey() })], expected),
    undefined,
  );
  assert.equal(
    matchDepositEvent([transfer({ to: wrongContract })], expected),
    undefined,
  );
  assert.equal(
    matchDepositEvent([transfer({ token: wrongContract })], expected),
    undefined,
  );
  assert.equal(
    matchDepositEvent([transfer({ value: amount - 1n })], expected),
    undefined,
  );
  assert.equal(
    matchDepositEvent([transfer(), transfer()], expected),
    undefined,
  );
});

test("conserva la identidad del depósito cuando el pagador es distinto", () => {
  const tx = envelope();
  const wrapped = TransactionBuilder.buildFeeBumpTransaction(
    sponsor,
    "200",
    tx,
    Networks.TESTNET,
  );
  wrapped.sign(sponsor);
  assert.ok(wrapped instanceof FeeBumpTransaction);
  assert.equal(
    inspectDepositEnvelope(wrapped.toXDR(), expected).innerHash,
    Buffer.from(tx.hash()).toString("hex"),
  );
  assert.throws(() =>
    inspectDepositEnvelope(tx.toXDR(), {
      ...expected,
      contractId: wrongContract,
    }),
  );
  assert.throws(() =>
    inspectDepositEnvelope(tx.toXDR(), { ...expected, amount: "100" }),
  );
});

test("reconcilia solo el resultado confirmado por RPC y conserva los hashes pendientes", async (t) => {
  const tx = envelope();
  const hash = Buffer.from(tx.hash()).toString("hex");
  let result = { status: "NOT_FOUND" };
  t.mock.method(globalThis, "fetch", async () => Response.json({ result }));
  assert.deepEqual(await verifyTestnetDeposit(hash, expected), {
    status: "pending",
  });
  result = { status: "FAILED" };
  assert.deepEqual(await verifyTestnetDeposit(hash, expected), {
    status: "failed",
  });
  result = {
    status: "SUCCESS",
    ledger: 9,
    createdAt: "1780000000",
    envelopeXdr: tx.toXDR(),
    events: { contractEventsXdr: [[transfer()]] },
  };
  assert.deepEqual(await verifyTestnetDeposit(hash, expected), {
    status: "confirmed",
    ledger: 9,
    eventIndex: 0,
    confirmedAt: new Date(1780000000 * 1000).toISOString(),
  });
  assert.deepEqual(
    await verifyTestnetDeposit(
      Buffer.from(envelope(Networks.PUBLIC).hash()).toString("hex"),
      expected,
    ),
    { status: "unmatched" },
  );
});
