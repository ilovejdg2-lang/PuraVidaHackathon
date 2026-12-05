import { createClient } from "@supabase/supabase-js";
import { Pool, type PoolClient } from "pg";
import {
  acceptsDonations,
  formatMoney,
  parseMoney,
  postgresConnectionOptions,
} from "@humanitarian-platform/shared";
import {
  donationBalance,
  inspectDepositEnvelope,
  preflightTestnetDeposit,
} from "@humanitarian-platform/stellar";
import { object, tw } from "./server";
import { fundPayload } from "./validation";

export async function previewCampaignDonation(
  request: Request,
  input: Record<string, unknown>,
) {
  const campaignId = uuid(input.campaignId);
  if (typeof input.address !== "string")
    throw new DonationRequestError(400, "Dirección inválida");
  return transaction(request, async (db, user) => {
    const {
      rows: [wallet],
    } = await db.query<{ id: string; address: string }>(
      "select id, address from resq.wallets where user_id=$1 and address=$2 and network='testnet'",
      [user, input.address],
    );
    if (!wallet)
      throw new DonationRequestError(
        404,
        "Verificá esta billetera desde Mi cuenta",
      );
    const campaign = await target(db, campaignId);
    const balance = await donationBalance(wallet.address);
    return {
      ...balance,
      walletId: wallet.id,
      name: campaign.name,
      organization: campaign.organization_name,
      contractId: campaign.escrow_contract_id,
    };
  });
}

type Attempt = {
  id: string;
  campaign_id: string;
  wallet_id: string;
  amount: string;
  escrow_contract_id: string;
  status: string;
  tx_hash: string | null;
  unsigned_xdr: string;
  inner_hash: string;
};
class DonationRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const uuidPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function uuid(value: unknown) {
  if (typeof value !== "string" || !uuidPattern.test(value))
    throw new DonationRequestError(400, "Identificador inválido");
  return value.toLowerCase();
}

let pool: Pool | undefined;
async function session(request: Request) {
  const token = /^Bearer (\S+)$/i.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  if (!token) throw new DonationRequestError(401, "Iniciá sesión para donar");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key)
    throw new DonationRequestError(503, "Supabase no configurado");
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
    error,
  } = await client.auth.getUser(token);
  if (error || !user || user.is_anonymous)
    throw new DonationRequestError(401, "Sesión inválida");
  return user.id;
}

async function transaction<T>(
  request: Request,
  work: (db: PoolClient, user: string) => Promise<T>,
): Promise<T> {
  const user = await session(request);
  const connectionString = process.env.DONATION_DATABASE_URL;
  if (!connectionString)
    throw new DonationRequestError(
      503,
      "Base de datos de donativos no configurada",
    );
  pool ??= new Pool({
    ...postgresConnectionOptions(connectionString, process.env.DATABASE_SSL_CA),
    connectionTimeoutMillis: 5000,
  });
  const db = await pool.connect();
  try {
    await db.query("begin");
    const active = await db.query(
      "select id from resq.profiles where id=$1 and active",
      [user],
    );
    if (!active.rowCount)
      throw new DonationRequestError(403, "Perfil inactivo o sin aprovisionar");
    const result = await work(db, user);
    await db.query("commit");
    return result;
  } catch (error) {
    await db.query("rollback");
    throw error;
  } finally {
    db.release();
  }
}

async function getWallet(db: PoolClient, user: string, walletId: string) {
  const {
    rows: [wallet],
  } = await db.query<{ address: string }>(
    "select address from resq.wallets where id=$1 and user_id=$2 and network='testnet'",
    [walletId, user],
  );
  if (!wallet)
    throw new DonationRequestError(
      404,
      "Billetera Testnet verificada no encontrada",
    );
  return wallet;
}

async function target(db: PoolClient, id: string) {
  const {
    rows: [campaign],
  } = await db.query<{
    name: string;
    organization_name: string;
    status: "active";
    escrow_status: "ready";
    escrow_contract_id: string;
    organization_status: string;
  }>("select * from resq.donation_targets where id=$1", [id]);
  if (
    !campaign ||
    campaign.organization_status !== "verified" ||
    !acceptsDonations({
      status: campaign.status,
      escrowStatus: campaign.escrow_status,
    }) ||
    !campaign.escrow_contract_id
  ) {
    throw new DonationRequestError(
      409,
      "Campaña sin escrow autorizado para recibir aportes",
    );
  }
  return campaign;
}

function prepared(attempt: Attempt) {
  return {
    id: attempt.id,
    unsignedXdr: attempt.status === "pending" ? attempt.unsigned_xdr : null,
    amount: formatMoney(parseMoney(attempt.amount)),
    contractId: attempt.escrow_contract_id,
    hash: attempt.tx_hash,
    status: attempt.status,
    network: "testnet",
  };
}

export async function prepareCampaignDonation(
  request: Request,
  input: Record<string, unknown>,
) {
  const campaignId = uuid(input.campaignId);
  const walletId = uuid(input.walletId);
  const key = uuid(request.headers.get("idempotency-key"));
  let amount: string;
  try {
    if (typeof input.amount !== "string" || input.amount.length > 24)
      throw new Error();
    const value = parseMoney(input.amount);
    if (value <= BigInt(0)) throw new Error();
    amount = formatMoney(value);
  } catch {
    throw new DonationRequestError(
      400,
      "Ingresá un monto positivo con hasta siete decimales",
    );
  }

  return transaction(request, async (db, user) => {
    await db.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      user + key,
    ]);
    const {
      rows: [existing],
    } = await db.query<Attempt>(
      `select id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, unsigned_xdr
       from resq.campaign_contributions where donor_user_id=$1 and idempotency_key=$2`,
      [user, key],
    );
    if (existing) {
      if (
        existing.campaign_id !== campaignId ||
        existing.wallet_id !== walletId ||
        parseMoney(existing.amount) !== parseMoney(amount)
      ) {
        throw new DonationRequestError(
          409,
          "La clave ya corresponde a otro intento",
        );
      }
      return prepared(existing);
    }

    const wallet = await getWallet(db, user, walletId);
    const campaign = await target(db, campaignId);
    const contractId = campaign.escrow_contract_id;
    const balance = await donationBalance(wallet.address);
    if (balance.status === "unavailable")
      throw new DonationRequestError(503, "Stellar no respondió");
    if (
      balance.status !== "ready" ||
      !balance.usdcAvailable ||
      parseMoney(balance.usdcAvailable) < parseMoney(amount)
    ) {
      throw new DonationRequestError(
        422,
        "Saldo USDC insuficiente o trustline sin habilitar",
      );
    }
    let payload;
    try {
      payload = fundPayload({ contractId, signer: wallet.address, amount });
    } catch {
      throw new DonationRequestError(
        422,
        "Monto o destino fuera de los límites del depósito",
      );
    }
    const response = await tw("/escrow/single-release/v2/fund", payload);
    if (!response.ok)
      throw new DonationRequestError(
        502,
        "Trustless Work no pudo preparar el depósito",
      );
    const { unsignedXdr } = object(await response.json());
    if (typeof unsignedXdr !== "string" || unsignedXdr.length > 19000) {
      throw new DonationRequestError(
        502,
        "Trustless Work devolvió una preparación inválida",
      );
    }
    let innerHash: string;
    try {
      ({ innerHash } = await preflightTestnetDeposit(unsignedXdr, {
        address: wallet.address,
        contractId,
        amount,
      }));
    } catch {
      throw new DonationRequestError(
        502,
        "El XDR de Trustless Work no corresponde al depósito",
      );
    }
    const {
      rows: [row],
    } = await db.query<Attempt>(
      `insert into resq.campaign_contributions (campaign_id, donor_user_id, wallet_id, amount,
         escrow_contract_id, idempotency_key, unsigned_xdr, inner_hash, recorded_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$2)
       returning id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, unsigned_xdr`,
      [
        campaignId,
        user,
        walletId,
        amount,
        contractId,
        key,
        unsignedXdr,
        innerHash,
      ],
    );
    return prepared(row);
  });
}

export async function submitCampaignDonation(
  request: Request,
  input: Record<string, unknown>,
  signedXdr: string,
) {
  const id = uuid(input.donationId);
  const submission = await transaction(request, async (db, user) => {
    await db.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [
      id,
    ]);
    const {
      rows: [attempt],
    } = await db.query<Attempt>(
      `select id, campaign_id, wallet_id, amount, escrow_contract_id, status, tx_hash, inner_hash
       from resq.campaign_contributions where id=$1 and donor_user_id=$2 and idempotency_key is not null`,
      [id, user],
    );
    if (!attempt) throw new DonationRequestError(404, "Donativo no encontrado");
    const wallet = await getWallet(db, user, attempt.wallet_id);
    let signed: ReturnType<typeof inspectDepositEnvelope>;
    try {
      signed = inspectDepositEnvelope(signedXdr, {
        address: wallet.address,
        contractId: attempt.escrow_contract_id,
        amount: attempt.amount,
      });
    } catch {
      throw new DonationRequestError(
        400,
        "El XDR firmado no corresponde al depósito",
      );
    }
    if (
      signed.innerHash !== attempt.inner_hash ||
      (attempt.tx_hash && signed.hash !== attempt.tx_hash)
    ) {
      throw new DonationRequestError(
        409,
        "El XDR firmado no coincide con el intento",
      );
    }
    if (attempt.status !== "pending") return { hash: signed.hash, send: false };
    if (!attempt.tx_hash) {
      const campaign = await target(db, attempt.campaign_id);
      if (campaign.escrow_contract_id !== attempt.escrow_contract_id) {
        throw new DonationRequestError(409, "Cambió el escrow de la campaña");
      }
      try {
        await db.query(
          "update resq.campaign_contributions set tx_hash=$2 where id=$1",
          [id, signed.hash],
        );
      } catch (error) {
        if ((error as { code?: string }).code === "23505") {
          throw new DonationRequestError(
            409,
            "La operación ya pertenece a otro intento",
          );
        }
        throw error;
      }
    }
    return { hash: signed.hash, send: true };
  });

  // A lost upstream response leaves the hash available for independent reconciliation.
  const relayAccepted = submission.send
    ? (await tw("/stellar/send-transaction", { signedXdr })).ok
    : null;
  return Response.json(
    { id, hash: submission.hash, relayAccepted },
    { status: 202 },
  );
}

export function donationError(error: unknown) {
  if (error instanceof DonationRequestError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error(
    "Falló la operación de donativos",
    error instanceof Error ? error.name : "Error",
  );
  return Response.json(
    { error: "No se pudo procesar el donativo" },
    { status: 503 },
  );
}
