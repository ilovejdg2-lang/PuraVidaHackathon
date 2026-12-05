import {
  Address,
  Asset,
  FeeBumpTransaction,
  Networks,
  StrKey,
  TransactionBuilder,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";

export const TESTNET_USDC_ISSUER =
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
const usdc = new Asset("USDC", TESTNET_USDC_ISSUER);
const tokenContract = usdc.contractId(Networks.TESTNET);

function units(value: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,7}))?$/.exec(value);
  if (!match) throw new Error("Importe inválido de Stellar");
  return (
    BigInt(match[1]) * 10_000_000n + BigInt((match[2] ?? "").padEnd(7, "0"))
  );
}

function decimal(value: bigint): string {
  return (
    String(value / 10_000_000n) +
    "." +
    String(value % 10_000_000n).padStart(7, "0")
  );
}

type BalanceLine = {
  asset_type: string;
  asset_code?: string;
  asset_issuer?: string;
  balance: string;
  selling_liabilities?: string;
  is_authorized?: boolean;
};
export async function donationBalance(address: string) {
  if (!StrKey.isValidEd25519PublicKey(address))
    throw new Error("Dirección Stellar inválida");
  const base = {
    address,
    network: "testnet" as const,
    assetCode: "USDC" as const,
    issuer: TESTNET_USDC_ISSUER,
  };
  try {
    const response = await fetch(
      "https://horizon-testnet.stellar.org/accounts/" + address,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    );
    const observedAt = new Date().toISOString();
    if (response.status === 404)
      return {
        ...base,
        observedAt,
        status: "unfunded" as const,
        usdcAvailable: null,
        xlm: null,
      };
    if (!response.ok) throw new Error("Horizon no disponible");
    const account = (await response.json()) as {
      account_id: string;
      balances: BalanceLine[];
    };
    if (account.account_id !== address || !Array.isArray(account.balances))
      throw new Error("Cuenta inválida");
    const line = account.balances.find(
      (b) => b.asset_code === "USDC" && b.asset_issuer === TESTNET_USDC_ISSUER,
    );
    const xlm =
      account.balances.find((b) => b.asset_type === "native")?.balance ?? null;
    const available = line
      ? units(line.balance) - units(line.selling_liabilities ?? "0")
      : 0n;
    const status = !line
      ? "no_trustline"
      : line.is_authorized !== true
        ? "unauthorized_trustline"
        : "ready";
    return {
      ...base,
      observedAt,
      status,
      xlm,
      usdcAvailable: line ? decimal(available > 0n ? available : 0n) : null,
    };
  } catch {
    return {
      ...base,
      observedAt: new Date().toISOString(),
      status: "unavailable" as const,
      usdcAvailable: null,
      xlm: null,
    };
  }
}

export type ExpectedDeposit = {
  address: string;
  contractId: string;
  amount: string;
};

function nativeAddress(value: xdr.ScVal | undefined): string | undefined {
  return value?.switch().name === "scvAddress"
    ? Address.fromScVal(value).toString()
    : undefined;
}

function isAmount(value: xdr.ScVal | undefined, amount: string): boolean {
  return (
    value?.switch().name === "scvI128" && scValToNative(value) === units(amount)
  );
}

export function inspectDepositEnvelope(
  envelope: string,
  expected: ExpectedDeposit,
) {
  const transaction = TransactionBuilder.fromXDR(envelope, Networks.TESTNET);
  const inner =
    transaction instanceof FeeBumpTransaction
      ? transaction.innerTransaction
      : transaction;
  const operation = inner.operations[0];
  if (
    inner.operations.length !== 1 ||
    operation?.type !== "invokeHostFunction" ||
    operation.func.switch().name !== "hostFunctionTypeInvokeContract"
  ) {
    throw new Error("Se esperaba una única invocación de depósito");
  }
  const call = operation.func.invokeContract();
  if (
    Address.fromScAddress(call.contractAddress()).toString() !==
      expected.contractId ||
    call.functionName().toString() !== "fund_escrow" ||
    !call.args().some((argument) => isAmount(argument, expected.amount)) ||
    (!call
      .args()
      .some((argument) => nativeAddress(argument) === expected.address) &&
      (operation.source ?? inner.source) !== expected.address)
  ) {
    throw new Error("La invocación no corresponde al depósito autorizado");
  }
  return {
    hash: transaction.hash().toString("hex"),
    innerHash: inner.hash().toString("hex"),
  };
}

export function matchDepositEvent(
  events: string[],
  expected: ExpectedDeposit,
): number | undefined {
  const moves: { index: number; valid: boolean }[] = [];
  for (const [index, encoded] of events.entries()) {
    const event = xdr.ContractEvent.fromXDR(encoded, "base64");
    const contract = event.contractId();
    if (
      event.type().name !== "contract" ||
      !contract ||
      StrKey.encodeContract(Buffer.from(contract as unknown as Uint8Array)) !==
        tokenContract
    )
      continue;
    const body = event.body().v0();
    const [type, from, to] = body.topics();
    if (
      type?.switch().name !== "scvSymbol" ||
      type.sym().toString() !== "transfer"
    )
      continue;
    if (
      nativeAddress(from) !== expected.address &&
      nativeAddress(to) !== expected.contractId
    )
      continue;
    const payload = body.data();
    const amount =
      payload.switch().name === "scvMap"
        ? payload
            .map()
            ?.find(
              (entry) =>
                entry.key().switch().name === "scvSymbol" &&
                entry.key().sym().toString() === "amount",
            )
            ?.val()
        : payload;
    moves.push({
      index,
      valid:
        nativeAddress(from) === expected.address &&
        nativeAddress(to) === expected.contractId &&
        isAmount(amount, expected.amount),
    });
  }
  return moves.length === 1 && moves[0].valid ? moves[0].index : undefined;
}

async function rpc(method: string, params: Record<string, string> = {}) {
  const response = await fetch("https://soroban-testnet.stellar.org", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  const body = await response.json();
  if (!response.ok || !body.result)
    throw new Error("Stellar RPC no disponible");
  return body.result as Record<string, unknown>;
}

export async function verifyTestnetDeposit(
  hash: string,
  expected: ExpectedDeposit,
) {
  const result = await rpc("getTransaction", { hash });
  if (result.status === "FAILED") return { status: "failed" } as const;
  if (result.status !== "SUCCESS") return { status: "pending" } as const;
  if (
    typeof result.envelopeXdr !== "string" ||
    typeof result.ledger !== "number" ||
    !Number.isSafeInteger(result.ledger) ||
    result.ledger <= 0 ||
    typeof result.createdAt !== "string" ||
    !/^\d+$/.test(result.createdAt)
  ) {
    throw new Error("Stellar RPC no devolvió la evidencia completa");
  }

  let operationEvents = (
    result.events as { contractEventsXdr?: string[][] } | undefined
  )?.contractEventsXdr?.[0];
  if (!operationEvents && typeof result.resultMetaXdr === "string") {
    const meta = xdr.TransactionMeta.fromXDR(result.resultMetaXdr, "base64");
    if (meta.switch() === 3)
      operationEvents = meta
        .v3()
        .sorobanMeta()
        ?.events()
        .map((event) => event.toXDR("base64"));
    if (meta.switch() === 4)
      operationEvents = meta
        .v4()
        .operations()[0]
        ?.events()
        .map((event) => event.toXDR("base64"));
  }
  if (!operationEvents)
    throw new Error("Stellar RPC no devolvió los eventos del contrato");

  try {
    if (inspectDepositEnvelope(result.envelopeXdr, expected).hash !== hash)
      return { status: "unmatched" } as const;
    const eventIndex = matchDepositEvent(operationEvents, expected);
    if (eventIndex !== undefined) {
      return {
        status: "confirmed",
        ledger: result.ledger,
        eventIndex,
        confirmedAt: new Date(Number(result.createdAt) * 1000).toISOString(),
      } as const;
    }
    return { status: "unmatched" } as const;
  } catch {
    return { status: "unmatched" } as const;
  }
}

export async function preflightTestnetDeposit(
  envelope: string,
  expected: ExpectedDeposit,
) {
  const inspected = inspectDepositEnvelope(envelope, expected);
  const result = await rpc("simulateTransaction", { transaction: envelope });
  if (result.error || !Array.isArray(result.events))
    throw new Error("El depósito no pudo simularse");
  const events: string[] = [];
  for (const encoded of result.events) {
    const diagnostic = xdr.DiagnosticEvent.fromXDR(encoded, "base64");
    if (diagnostic.inSuccessfulContractCall())
      events.push(diagnostic.event().toXDR("base64"));
  }
  if (matchDepositEvent(events, expected) === undefined)
    throw new Error("La simulación no mostró el depósito autorizado");
  return inspected;
}
