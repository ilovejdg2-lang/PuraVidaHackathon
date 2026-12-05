"use client";
import { useCavos } from "@cavos/kit/react";
import { Alert, Button, Stack } from "@mui/material";
import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import type {
  ActorProfile,
  WalletChallenge,
} from "@humanitarian-platform/shared";
import { api } from "./api";

function LinkWallet({
  getToken,
  appSessionEmail,
}: {
  getToken: () => Promise<string>;
  appSessionEmail?: string | null;
}) {
  const {
    wallet,
    authError,
    isLoading,
    openModal,
    isAuthenticated,
    logout,
  } = useCavos();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useState<{
    status: string;
    usdcAvailable: string | null;
    xlm: string | null;
    observedAt: string;
  }>();
  const [profileSnapshot, setProfileSnapshot] = useState<ActorProfile | null>(
    null,
  );

  useEffect(() => {
    if (authError) console.warn("[cavos]", authError);
  }, [authError]);

  useEffect(() => {
    let cancelled = false;
    void getToken()
      .then((token) => api<ActorProfile>("me", token))
      .then((next) => {
        if (!cancelled) setProfileSnapshot(next);
      })
      .catch(() => {
        if (!cancelled) setProfileSnapshot(null);
      });
    return () => {
      cancelled = true;
    };
  }, [getToken]);

  async function readBalance() {
    if (wallet?.chain !== "stellar") return;
    setBusy(true);
    setNotice("");
    try {
      const token = await getToken();
      const profile = await api<ActorProfile>("me", token);
      const linked = profile.wallets.find(
        (entry) =>
          entry.address === wallet.address && entry.network === "testnet",
      );
      if (!linked)
        throw new Error("Verificá la billetera antes de consultar el saldo.");
      const next = await api<NonNullable<typeof balance>>(
        "me/wallets/" + linked.id + "/balance",
        token,
      );
      setBalance(next);
      if (next.status === "ready" && next.usdcAvailable === "0") {
        setNotice("Saldo USDC en Testnet: 0 (consulta correcta).");
      }
    } catch (error) {
      setBalance(undefined);
      setNotice(
        error instanceof Error
          ? error.message
          : "No se pudo consultar el saldo.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function link() {
    if (wallet?.chain !== "stellar") return;
    setBusy(true);
    setNotice("");
    try {
      const token = await getToken();
      const proof = await api<WalletChallenge>("me/wallets/challenges", token, {
        address: wallet.address,
        network: "testnet",
      });
      const signed = await wallet.signMessage(proof.message);
      const signature = btoa(String.fromCharCode(...signed.signature));
      await api("me/wallets/verify", token, { id: proof.id, signature });
      const nextProfile = await api<ActorProfile>("me", token);
      setProfileSnapshot(nextProfile);
      setNotice("Control de la billetera verificado.");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No se pudo verificar la billetera.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function designate(orgId: string) {
    if (wallet?.chain !== "stellar") return;
    setBusy(true);
    setNotice("");
    try {
      const token = await getToken();
      const nextProfile =
        profileSnapshot ?? (await api<ActorProfile>("me", token));
      setProfileSnapshot(nextProfile);
      const linked = nextProfile.wallets.find(
        (entry) =>
          entry.address === wallet.address && entry.network === "testnet",
      );
      if (!linked) {
        throw new Error("Verificá la billetera antes de designarla.");
      }
      await api("me/organizations/" + orgId + "/designation", token, {
        walletId: linked.id,
      });
      setNotice(
        "Billetera designada como receptora de la organización para escrow/donaciones.",
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No se pudo designar la billetera.",
      );
    } finally {
      setBusy(false);
    }
  }

  const walletReady = Boolean(wallet?.address && wallet.chain === "stellar");
  const cavosPending = !walletReady && !authError && isLoading;

  return (
    <section>
      <h2>Billetera Testnet</h2>
      <Stack spacing={1}>
        <Alert severity="info">
          Sesión de la app (Google/Supabase)
          {appSessionEmail ? `: ${appSessionEmail}` : ""} — distinta de la
          sesión Cavos que abre la bóveda para firmar.
        </Alert>
        {authError && (
          <Alert severity="warning">
            Cavos no pudo abrir la bóveda. Si ves «sign in to open this
            wallet», la app no debe enviar el JWT de Supabase a Cavos hasta
            registrar ese emisor en el panel de Cavos. Usá «Abrir Cavos» para
            la sesión de billetera. Detalle: {authError}
          </Alert>
        )}
        <p style={{ overflowWrap: "anywhere" }}>
          {wallet?.address
            ? wallet.address
            : cavosPending
              ? "Conectando con Cavos…"
              : "Billetera aún no disponible para firmar."}
        </p>
        {wallet?.status && <p>Estado Cavos: {wallet.status}</p>}
        {!walletReady && (
          <Button variant="contained" onClick={() => openModal()}>
            Abrir Cavos (sesión de billetera)
          </Button>
        )}
        {isAuthenticated && (
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await logout();
                setBalance(undefined);
                setNotice("Sesión Cavos cerrada (la app puede seguir abierta).");
              } finally {
                setBusy(false);
              }
            }}
          >
            Cerrar sesión Cavos
          </Button>
        )}
        <Button disabled={!walletReady || busy} onClick={link}>
          Verificar billetera
        </Button>
        <Button disabled={!walletReady || busy} onClick={readBalance}>
          Consultar saldo Testnet
        </Button>
        {(profileSnapshot?.memberships ?? []).map((membership) =>
          membership.role === "operator" ? (
            <Button
              key={membership.organizationId}
              disabled={!walletReady || busy}
              onClick={() => void designate(membership.organizationId)}
            >
              Designar como receptora de mi organización
            </Button>
          ) : null,
        )}
        {balance && (
          <p>
            {balance.status === "ready"
              ? `${balance.usdcAvailable} USDC disponibles · ${balance.xlm} XLM`
              : (
                  {
                    unfunded: "Cuenta sin crear en Testnet",
                    no_trustline: "Trustline USDC ausente",
                    unauthorized_trustline: "Trustline USDC sin autorización",
                    unavailable: "Stellar no disponible",
                  } as Record<string, string>
                )[balance.status] || balance.status}{" "}
            · {new Date(balance.observedAt).toLocaleString("es-CR")}
          </p>
        )}
        <p role="status">{notice}</p>
      </Stack>
    </section>
  );
}

/** Kept for DonationFlow imports — no longer nests CavosProvider. */
export function AccountWalletProvider({
  children,
}: {
  session: Session | null;
  getToken: () => Promise<string>;
  children: ReactNode;
}) {
  return <>{children}</>;
}

export default function Wallet({
  session,
  getToken,
}: {
  session: Session | null;
  getToken: () => Promise<string>;
}) {
  if (!session) return null;
  return (
    <LinkWallet
      key={session.user.id}
      appSessionEmail={session.user.email}
      getToken={getToken}
    />
  );
}
