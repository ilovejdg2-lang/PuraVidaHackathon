"use client";
import { CavosProvider, useCavos, type CavosConfig } from "@cavos/kit/react";
import { Button } from "@mui/material";
import { useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { WalletChallenge } from "@humanitarian-platform/shared";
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
      <p role="status">{notice}</p>
    </section>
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
    <CavosProvider
      config={config}
      identity={
        session ? { userId: session.user.id, email: session.user.email } : null
      }
      identityToken={getToken}
    >
      {session && <LinkWallet key={session.user.id} getToken={getToken} />}
    </CavosProvider>
  );
}
