"use client";
import { CavosProvider, useCavos, type CavosConfig } from "@cavos/kit/react";
import { Button } from "@mui/material";
import { useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import type {
  ActorProfile,
  WalletChallenge,
} from "@humanitarian-platform/shared";
import { api } from "./api";
const config: CavosConfig = {
  appId: process.env.NEXT_PUBLIC_CAVOS_APP_ID,
  appSalt: "resq-network",
  environment: "development",
  chains: ["stellar"],
  defaultChain: "stellar",
  network: "testnet",
  deviceApproval: "passkey",
};
function LinkWallet({ getToken }: { getToken: () => Promise<string> }) {
  const [balance, setBalance] = useState<{
    status: string;
    usdcAvailable: string | null;
    xlm: string | null;
    observedAt: string;
  }>();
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
      setBalance(
        await api<NonNullable<typeof balance>>(
          "me/wallets/" + linked.id + "/balance",
          token,
        ),
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No se pudo consultar el saldo.",
      );
    } finally {
      setBusy(false);
    }
  }
  const { wallet, authError } = useCavos();
  const [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  async function link() {
    if (wallet?.chain !== "stellar") return;
    setBusy(true);
    try {
      const token = await getToken();
      const proof = await api<WalletChallenge>("me/wallets/challenges", token, {
        address: wallet.address,
        network: "testnet",
      });
      const signed = await wallet.signMessage(proof.message);
      const signature = btoa(String.fromCharCode(...signed.signature));
      await api("me/wallets/verify", token, { id: proof.id, signature });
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
  return (
    <section>
      <h2>Billetera Testnet</h2>
      <p style={{ overflowWrap: "anywhere" }}>
        {wallet?.address || authError || "Conectando con Cavos…"}
      </p>
      <Button disabled={!wallet || busy} onClick={link}>
        Verificar billetera
      </Button>
      <Button disabled={!wallet || busy} onClick={readBalance}>
        Consultar saldo Testnet
      </Button>
      {balance && (
        <p>
          {balance.status === "ready"
            ? balance.usdcAvailable +
              " USDC disponibles · " +
              balance.xlm +
              " XLM"
            : (
                {
                  unfunded: "Cuenta sin crear en Testnet",
                  no_trustline: "Trustline USDC ausente",
                  unauthorized_trustline: "Trustline USDC sin autorización",
                  unavailable: "Stellar no disponible",
                } as Record<string, string>
              )[balance.status]}{" "}
          · {new Date(balance.observedAt).toLocaleString("es-CR")}
        </p>
      )}
      <p role="status">{notice}</p>
    </section>
  );
}
export function AccountWalletProvider({
  session,
  getToken,
  children,
}: {
  session: Session | null;
  getToken: () => Promise<string>;
  children: ReactNode;
}) {
  return (
    <CavosProvider
      config={config}
      identity={
        session ? { userId: session.user.id, email: session.user.email } : null
      }
      identityToken={getToken}
    >
      {children}
    </CavosProvider>
  );
}

export default function Wallet({
  session,
  getToken,
}: {
  session: Session | null;
  getToken: () => Promise<string>;
}) {
  return (
    <AccountWalletProvider session={session} getToken={getToken}>
      {session && <LinkWallet key={session.user.id} getToken={getToken} />}
    </AccountWalletProvider>
  );
}
