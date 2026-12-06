"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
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
  isContactComplete,
  stellarExplorerTxUrl,
  parseMoney,
} from "@humanitarian-platform/shared";
import { AccountWalletProvider } from "../../../cuenta/wallet";
import { api } from "../../../cuenta/api";
import { ContactProfileForm } from "../../../../src/auth/ContactProfileForm";
import { useSessionProfile } from "../../../../src/auth/useSessionProfile";
import { signIn } from "next-auth/react";
import { SiteHeader } from "../../../../src/components/SiteHeader";
import { USDC_ISSUER } from "@humanitarian-platform/shared";
import { analytics } from "../../../../src/lib/analytics";

type Preview = {
  address: string;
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

/**
 * True when a Cavos/Stellar signing call was rejected by the user (they
 * declined the signature prompt). The Cavos SDK surfaces this as an error
 * whose message contains "cancelled" (or a DOMException `NotAllowedError`),
 * matching its own internal `isDeclined` detection. We mirror that here so we
 * only fire `wallet_reject` on a genuine user decline, not on transaction
 * failures (bad sequence, insufficient fee, relay errors, …).
 */
function isWalletReject(error: unknown): boolean {
  if (
    typeof DOMException !== "undefined" &&
    error instanceof DOMException &&
    error.name === "NotAllowedError"
  ) {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.includes("cancelled");
}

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
  economicNeedId,
}: {
  campaignId: string;
  token: string;
  userId: string;
  economicNeedId: string | null;
}) {
  const { wallet, openModal, authError } = useCavos();
  const [walletPreview, setPreview] = useState<Preview>();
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
  const lastAmountRef = useRef<string | undefined>(undefined);
  const stellar =
    wallet?.chain === "stellar" && wallet.network === "stellar-testnet"
      ? wallet
      : null;
  // True when a Stellar wallet is connected but on the wrong network (e.g.
  // mainnet). Used to fire the `wallet_wrong_network` analytics event.
  const wrongStellarNetwork =
    wallet?.chain === "stellar" && wallet.network !== "stellar-testnet";

  useEffect(() => {
    if (wrongStellarNetwork) analytics.walletWrongNetwork();
  }, [wrongStellarNetwork]);
  const preview =
    walletPreview?.address === stellar?.address ? walletPreview : undefined;
  const needsWalletSetup =
    preview?.status === "unfunded" || preview?.status === "no_trustline";
  const hasUsdc =
    preview?.status === "ready" &&
    preview.usdcAvailable !== null &&
    parseMoney(preview.usdcAvailable) > BigInt(0);

  useEffect(() => {
    lastAmountRef.current = prepared?.amount;
  }, [prepared?.amount]);

  useEffect(() => {
    if (confirmed) analytics.donationSuccess({ campaignId, amount: lastAmountRef.current });
    if (failed) analytics.donationFail({ campaignId });
  }, [confirmed, failed, campaignId]);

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

  async function refreshPreview(address: string) {
    const next = await escrow<Preview>("fund", token, {
      campaignId,
      address,
      intent: "preview",
    });
    setPreview(next);
    return next;
  }

  async function prepareWallet() {
    if (!stellar || stellar.status === "needs-device-approval") return;
    setStatus("");
    let next = await refreshPreview(stellar.address);
    if (next.status === "unfunded") {
      if (stellar.status !== "undeployed") {
        throw new Error(
          "La cuenta aún no aparece en Stellar Testnet. Consultá el saldo antes de reintentar.",
        );
      }
      await stellar.create();
      next = await refreshPreview(stellar.address);
    }
    if (next.status === "ready") return;
    if (next.status !== "no_trustline") {
      throw new Error(balanceLabels[next.status]);
    }

    await stellar.addTrustline({ code: "USDC", issuer: USDC_ISSUER });
    setStatus(
      "USDC habilitado. Volvé a consultar el saldo después de cargar USDC de prueba.",
    );
    await refreshPreview(stellar.address);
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
      {economicNeedId && (
        <Alert severity="info">
          Aporte económico vinculado a la necesidad {economicNeedId}. Solo se
          confirma como exitoso tras verificación real en Stellar Testnet.
        </Alert>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      {authError && <Alert severity="warning">{authError}</Alert>}
      {!stellar && (
        <Stack spacing={1}>
          <Alert severity="info">
            La sesión de Google de la app no abre sola la bóveda Cavos. Abrí
            Cavos para firmar en Testnet.
          </Alert>
          <Button variant="contained" onClick={() => openModal()}>
            Abrir Cavos (sesión de billetera)
          </Button>
        </Stack>
      )}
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
            await refreshPreview(stellar.address);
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
          {!prepared && needsWalletSetup && (
            <Alert severity="info">
              Al continuar, Cavos prepara tu billetera para recibir USDC de
              prueba.
            </Alert>
          )}
          {!prepared && preview.status === "ready" && !hasUsdc && (
            <Alert severity="info">
              Cargá USDC de Stellar Testnet en tu dirección {preview.address}.
              Después, volvé a consultar el saldo.
              <Button
                href="https://faucet.circle.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir faucet de Circle
              </Button>
            </Alert>
          )}
          <TextField
            label="Monto en USDC"
            value={amount}
            disabled={!!prepared || busy || !hasUsdc}
            onChange={(event) => setAmount(event.target.value)}
            slotProps={{ htmlInput: { inputMode: "decimal", maxLength: 24 } }}
          />
          {!prepared && (
            <Button
              variant="contained"
              disabled={
                busy ||
                !stellar ||
                stellar.status === "needs-device-approval" ||
                (!needsWalletSetup && !hasUsdc)
              }
              onClick={() =>
                void work(async () => {
                  analytics.donationStart({ campaignId });
                  if (needsWalletSetup) {
                    await prepareWallet();
                    return;
                  }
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
              {needsWalletSetup
                ? "Continuar con el donativo"
                : "Revisar donativo"}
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
                  analytics.donationSubmit({ campaignId });
                  let envelope = signed;
                  if (!envelope) {
                    try {
                      envelope = await stellar.signXdr(prepared.unsignedXdr);
                    } catch (error) {
                      if (isWalletReject(error)) analytics.walletReject();
                      throw error;
                    }
                  }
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
  const { session, token, ready, profile, refresh } =
    useSessionProfile();
  const search = useSearchParams();
  const economicNeedId = search.get("needId");
  const [authMessage, setAuthMessage] = useState("");
  const contactReady = profile ? isContactComplete(profile) : false;
  return (
    <>
    <SiteHeader />
    <Container maxWidth="sm" sx={{ py: 5 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Donar dinero
      </Typography>
      {!ready && <p>Consultando sesión…</p>}
      {authMessage && <Alert severity="error">{authMessage}</Alert>}
      {ready && !session && (
        <Button
          onClick={() => {
            void signIn("github", { redirectTo: location.href }).catch(
              (error: unknown) => {
                setAuthMessage(
                  error instanceof Error
                    ? error.message
                    : "No se pudo iniciar sesión.",
                );
              },
            );
          }}
        >
          Entrar con GitHub
        </Button>
      )}
      {session && token && profile && !contactReady && (
        <Stack spacing={2} sx={{ mb: 3 }}>
          <Alert severity="info">
            Antes del primer donativo, completá tu contacto. Se reutilizará
            después.
          </Alert>
          <ContactProfileForm
            token={token}
            profile={profile}
            submitLabel="Guardar y continuar"
            onSaved={() => refresh()}
          />
        </Stack>
      )}
      {session && token && contactReady && (
        <AccountWalletProvider
          session={session}
          getToken={async () => {
            if (!token) throw new Error("La sesión ha cambiado");
            return token;
          }}
        >
          <Donate
            key={session.user.id}
            campaignId={campaignId}
            token={token}
            userId={session.user.id!}
            economicNeedId={economicNeedId}
          />
        </AccountWalletProvider>
      )}
      {session && token && !profile && (
        <Typography role="status">Cargando perfil…</Typography>
      )}
    </Container>
    </>
  );
}
