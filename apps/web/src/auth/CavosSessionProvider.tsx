"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { CavosProvider, useCavos } from "@cavos/kit/react";
import { useSession } from "next-auth/react";
import { cavosBrowserConfig } from "./cavosConfig";

async function googleProof(signal?: AbortSignal) {
  const response = await fetch("/api/auth/cavos-token", { cache: "no-store", signal });
  if (!response.ok) throw new Error("Volvé a entrar con Google para abrir tu billetera.");
  return await response.json() as { idToken: string; recoveryEligible: boolean };
}

function RestoreGoogleWallet() {
  const { walletStatus, wallet, isLoading, submitSocialRecoveryToken } = useCavos();
  const attempted = useRef(false);
  const needsProof = wallet && (wallet.status === "needs-device-approval" || walletStatus.isNewAccount);

  useEffect(() => {
    if (!needsProof || isLoading || attempted.current) return;
    const controller = new AbortController();
    void googleProof(controller.signal).then(proof => {
      if (controller.signal.aborted || attempted.current) return;
      attempted.current = true;
      if (proof.recoveryEligible) submitSocialRecoveryToken(proof.idToken);
    }).catch(() => {
      // Wallet UI offers re-authentication if the Google proof isn't available.
    });
    return () => controller.abort();
  }, [isLoading, needsProof, submitSocialRecoveryToken]);

  return null;
}

const googleConfig = { ...cavosBrowserConfig, socialRecovery: true } as const;
const modal = { appName: "CORA", theme: "light" } as const;

export function CavosSessionProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const userId = session?.cavosGoogleSubject;
  const identityToken = useCallback(async () => (await googleProof()).idToken, []);

  if (!cavosBrowserConfig.appId) return children;

  if (userId || status === "loading") {
    return (
      <CavosProvider
        key={userId ?? "loading"}
        config={userId ? googleConfig : cavosBrowserConfig}
        modal={modal}
        identity={userId ? { userId, email: session?.user.email ?? undefined } : null}
        identityToken={identityToken}
      >
        {userId && <RestoreGoogleWallet />}
        {children}
      </CavosProvider>
    );
  }

  return <CavosProvider config={cavosBrowserConfig} modal={modal}>{children}</CavosProvider>;
}
