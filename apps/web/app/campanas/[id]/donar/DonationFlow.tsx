"use client";

import { useRef, useState } from "react";
import { useCavos } from "@cavos/kit/react";
import {
  Alert,
  Button,
  Container,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  stellarExplorerTxUrl,
  parseMoney,
} from "@humanitarian-platform/shared";
import { AccountWalletProvider } from "../../../cuenta/wallet";
import { api } from "../../../cuenta/api";
import { useSessionProfile } from "../../../../src/auth/useSessionProfile";

type Preview = {
  walletId: string;
  name: string;
  organization: string;
  contractId: string;
  usdcAvailable: string | null;
  xlm: string | null;
  observedAt: string;
  status:
    | "ready"
    | "unfunded"
    | "no_trustline"
    | "unauthorized_trustline"
    | "unavailable";
};
type Prepared = {
  id: string;
  amount: string;
  contractId: string;
  unsignedXdr: string | null;
  hash: string | null;
};
const balanceLabels: Record<Preview["status"], string> = {
  ready: "Cuenta activa",
  unfunded: "La cuenta Stellar todavía no está creada",
  no_trustline: "Falta habilitar la trustline de USDC",
  unauthorized_trustline: "La trustline de USDC no está autorizada",
  unavailable: "Stellar no respondió",
};

async function escrow<T>(
  path: string,
  token: string,
  body: object,
  key?: string,
): Promise<T> {
  const response = await fetch("/api/escrow/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error ?? "No se pudo continuar con el donativo");
  return data;
}

function Donate({
  campaignId,
  token,
  userId,
}: {
  campaignId: string;
  token: string;
  userId: string;
}) {
  const { wallet } = useCavos();
  const [preview, setPreview] = useState<Preview>();
  const [amount, setAmount] = useState("");
  const [prepared, setPrepared] = useState<Prepared>();
  const [signed, setSigned] = useState<string>();
  const [hash, setHash] = useState<string>();
  const [confirmed, setConfirmed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attemptKeyName, setAttemptKeyName] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inProgress = useRef(false);
  const stellar = wallet?.chain === "stellar" ? wallet : null;

  async function work(action: () => Promise<void>) {
    if (inProgress.current) return;
    inProgress.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "No se pudo completar la acción",
      );
    } finally {
      inProgress.current = false;
      setBusy(false);
    }
  }

  async function check(id: string) {
    const result = await api<{ status: string }>(
      "campaigns/" + campaignId + "/contributions",
      token,
      { donationId: id },
    );
    setConfirmed(result.status === "confirmed");
    setFailed(result.status === "failed");
    setStatus(
      result.status === "confirmed"
        ? "Donativo verificado en Stellar Testnet."
        : result.status === "failed"
          ? "Stellar registró la transacción como fallida."
          : "Pendiente de verificación en Stellar.",
    );
  }

  return (
    <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {!stellar && <p>Conectando la billetera Cavos…</p>}
      {stellar?.status === "needs-device-approval" && (
        <Alert severity="info">
          Aprobá este dispositivo en Cavos para poder firmar.
        </Alert>
      )}
      <Button
        disabled={!stellar || busy || !!prepared}
        onClick={() =>
          void work(async () => {
            if (!stellar) return;
            setPreview(
              await escrow<Preview>("fund", token, {
                campaignId,
                address: stellar.address,
                intent: "preview",
              }),
            );
          })
        }
      >
        Consultar saldo y campaña
      </Button>
      {preview && (
        <>
          <Typography variant="h5" component="h2">
            {preview.name}
          </Typography>
          <Typography>{preview.organization} · Stellar Testnet</Typography>
          <Typography>{balanceLabels[preview.status]}</Typography>
          {preview.usdcAvailable !== null && (
            <Typography>Disponible: {preview.usdcAvailable} USDC</Typography>
          )}
          {preview.xlm !== null && <Typography>XLM: {preview.xlm}</Typography>}
          <Typography>
            Consultado: {new Date(preview.observedAt).toLocaleString("es-CR")}
          </Typography>
          <TextField
            label="Monto en USDC"
            value={amount}
            disabled={!!prepared || busy}
            onChange={(event) => setAmount(event.target.value)}
            slotProps={{ htmlInput: { inputMode: "decimal", maxLength: 24 } }}
          />
          {!prepared && (
            <Button
              variant="contained"
              disabled={busy || preview.status !== "ready"}
              onClick={() =>
                void work(async () => {
                  const value = amount.trim().replace(",", ".");
                  if (parseMoney(value) <= BigInt(0))
                    throw new Error("Ingresá un monto mayor que cero");
                  const keyName = [
                    "resq-donation",
                    userId,
                    campaignId,
                    preview.walletId,
                    parseMoney(value),
                  ].join(":");
                  const key =
                    sessionStorage.getItem(keyName) ?? crypto.randomUUID();
                  sessionStorage.setItem(keyName, key);
                  setAttemptKeyName(keyName);
                  const attempt = await escrow<Prepared>(
                    "fund",
                    token,
                    { campaignId, walletId: preview.walletId, amount: value },
                    key,
                  );
                  setPrepared(attempt);
                  if (attempt.hash) {
                    setHash(attempt.hash);
                    await check(attempt.id);
                  }
                })
              }
            >
              Revisar donativo
            </Button>
          )}
        </>
      )}
      {prepared && (
        <>
          <Typography>Aporte de {prepared.amount} USDC al escrow</Typography>
          <Typography sx={{ overflowWrap: "anywhere" }}>
            {prepared.contractId}
          </Typography>
          {!failed && !confirmed && prepared.unsignedXdr && (
            <Button
              variant="contained"
              disabled={busy || !stellar}
              onClick={() =>
                void work(async () => {
                  if (!stellar || !prepared.unsignedXdr) return;
                  const envelope =
                    signed ?? (await stellar.signXdr(prepared.unsignedXdr));
                  setSigned(envelope);
                  const result = await escrow<{
                    hash: string;
                    relayAccepted: boolean | null;
                  }>("submit", token, {
                    donationId: prepared.id,
                    signedXdr: envelope,
                  });
                  setHash(result.hash);
                  setStatus(
                    result.relayAccepted === false
                      ? "El envío no pudo comprobarse. Podés reenviar la misma transacción."
                      : "Pendiente de verificación en Stellar.",
                  );
                  await check(prepared.id);
                })
              }
            >
              {signed || hash
                ? "Reenviar la misma transacción"
                : "Firmar y enviar con Cavos"}
            </Button>
          )}
          {!signed && !hash && (
            <Button disabled={busy} onClick={() => setPrepared(undefined)}>
              Cambiar monto
            </Button>
          )}
        </>
      )}
      {hash && (
        <Button href={stellarExplorerTxUrl(hash)}>
          Ver transacción en Stellar Testnet
        </Button>
      )}
      {hash && prepared && !confirmed && (
        <Button
          disabled={busy}
          onClick={() => void work(() => check(prepared.id))}
        >
          Consultar confirmación
        </Button>
      )}
      {status && <p role="status">{status}</p>}
      {(confirmed || failed) && (
        <Button
          onClick={() => {
            if (attemptKeyName) sessionStorage.removeItem(attemptKeyName);
            setPrepared(undefined);
            setSigned(undefined);
            setHash(undefined);
            setConfirmed(false);
            setFailed(false);
            setStatus("");
          }}
        >
          Hacer otro aporte
        </Button>
      )}
      {confirmed && prepared && (
        <Button href={"/cuenta/donativos?recibo=" + prepared.id}>
          Ver comprobante
        </Button>
      )}
      <Button href="/cuenta/donativos">Ir a mi historial</Button>
    </Stack>
  );
}

export default function DonationFlow({ campaignId }: { campaignId: string }) {
  const { session, token, ready, supabase } = useSessionProfile();
  const [authMessage, setAuthMessage] = useState("");
  return (
    <Container maxWidth="sm" sx={{ py: 5 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Donar a la campaña
      </Typography>
      {!ready && <p>Consultando sesión…</p>}
      {authMessage && <Alert severity="error">{authMessage}</Alert>}
      {ready && !session && (
        <Button
          disabled={!supabase}
          onClick={() => {
            void supabase?.auth
              .signInWithOAuth({
                provider: "google",
                options: { redirectTo: location.href },
              })
              .then(({ error }) => {
                if (error) setAuthMessage(error.message);
              });
          }}
        >
          Entrar con Google
        </Button>
      )}
      {session && token && (
        <AccountWalletProvider
          session={session}
          getToken={async () => {
            const next = await supabase?.auth.getSession();
            return next?.data.session?.access_token ?? token;
          }}
        >
          <Donate
            key={session.user.id}
            campaignId={campaignId}
            token={token}
            userId={session.user.id}
          />
        </AccountWalletProvider>
      )}
    </Container>
  );
}
