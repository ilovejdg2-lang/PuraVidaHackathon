"use client";
import { useCavos } from "@cavos/kit/react";
import {
  Alert,
  Button,
  Collapse,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useEffect, useId, useState, type ReactNode } from "react";
import type { Session } from "next-auth";
import { signIn } from "next-auth/react";
import { stellarExplorerTxUrl } from "@humanitarian-platform/shared";
import type {
  ActorProfile,
  WalletChallenge,
} from "@humanitarian-platform/shared";
import { api } from "./api";
import { USDC_ISSUER } from "@humanitarian-platform/shared";

type TestnetBalance = {
  address: string;
  status:
    | "ready"
    | "unfunded"
    | "no_trustline"
    | "unauthorized_trustline"
    | "unavailable";
  usdcAvailable: string | null;
  xlm: string | null;
  observedAt: string;
};

const balanceMessages = {
  unfunded: "Tu billetera todavía no está activa en Stellar Testnet.",
  no_trustline: "Activá USDC para poder recibir saldo de prueba en tu billetera.",
  unauthorized_trustline: "Tu billetera aún está pendiente de autorización para recibir USDC.",
  unavailable: "No pudimos consultar Stellar. Volvé a intentar en un momento.",
};

function LinkWallet({
  getToken,
  appSessionEmail,
  googleWallet,
}: {
  getToken: () => Promise<string>;
  appSessionEmail?: string | null;
  googleWallet: boolean;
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
  const [lastBalance, setBalance] = useState<TestnetBalance>();
  const [activatingUsdc, setActivatingUsdc] = useState(false);
  const [usdcActivation, setUsdcActivation] = useState<{
    address: string;
    hash: string;
  }>();
  const [showUsdcHelp, setShowUsdcHelp] = useState(false);
  const usdcHelpId = useId();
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

  async function refreshBalance(address: string) {
    const token = await getToken();
    const profile = await api<ActorProfile>("me", token);
    const linked = profile.wallets.find(
      (entry) => entry.address === address && entry.network === "testnet",
    );
    if (!linked) {
      throw new Error("Verificá la billetera antes de consultar o activar USDC.");
    }
    const next = await api<TestnetBalance>(
      `me/wallets/${linked.id}/balance`,
      token,
    );
    setBalance(next);
    return next;
  }

  async function readBalance() {
    if (!testnetWallet) return;
    setBusy(true);
    setNotice("");
    try {
      await refreshBalance(testnetWallet.address);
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

  async function enableUsdc() {
    if (!testnetWallet || needsDeviceApproval || busy) return;
    const address = testnetWallet.address;
    setBusy(true);
    setActivatingUsdc(true);
    setNotice("");
    let confirmed = false;
    try {
      let next = await refreshBalance(address);
      if (next.status === "unfunded" && testnetWallet.status === "undeployed") {
        await testnetWallet.create();
        next = await refreshBalance(address);
      }
      if (next.status === "no_trustline") {
        const hash = await testnetWallet.addTrustline({
          code: "USDC",
          issuer: USDC_ISSUER,
        });
        confirmed = true;
        setUsdcActivation({ address, hash });
        next = await refreshBalance(address);
      }
      if (next.status === "ready") {
        setNotice("USDC activado. Tu billetera ya puede recibir saldo de prueba.");
      } else if (confirmed) {
        setNotice(
          "La activación se confirmó en Stellar. Volvé a consultar el saldo para actualizarlo.",
        );
      } else if (next.status === "unfunded") {
        setNotice(
          "Tu billetera todavía no aparece en Stellar. Volvé a consultar el saldo en un momento.",
        );
      }
    } catch (error) {
      console.warn("[cavos] No se pudo terminar la activación de USDC", error);
      setNotice(
        confirmed
          ? "USDC se activó, pero no pudimos actualizar el saldo. Volvé a consultar."
          : "No pudimos activar USDC. Podés volver a intentarlo.",
      );
    } finally {
      setActivatingUsdc(false);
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

  const walletReady = Boolean(wallet?.address && wallet.chain === "stellar" && wallet.status !== "needs-device-approval");
  const cavosPending = !walletReady && !authError && isLoading;
  const testnetWallet =
    wallet?.chain === "stellar" && wallet.network === "stellar-testnet"
      ? wallet
      : null;
  const needsDeviceApproval = testnetWallet?.status === "needs-device-approval";
  const balance =
    lastBalance?.address === testnetWallet?.address ? lastBalance : undefined;
  const canActivateUsdc =
    balance?.status === "no_trustline" ||
    (balance?.status === "unfunded" && testnetWallet?.status === "undeployed");

  return (
    <section>
      <Typography variant="h3" component="h2" sx={{ mb: 2, fontSize: { xs: 26, sm: 31 } }}>
        BILLETERA TESTNET
      </Typography>
      <Stack spacing={1} sx={{ "& > .MuiButton-root": { alignSelf: "flex-start" } }}>
        <Alert severity="info">
          {googleWallet
            ? "Tu billetera se abre con la cuenta de Google que usaste para entrar a CORA."
            : `Conectá tu billetera para firmar con Cavos${appSessionEmail ? ` (${appSessionEmail})` : ""}.`}
        </Alert>
        {authError && (
          <Alert severity="warning">
            {googleWallet ? "No pudimos abrir tu billetera. Volvé a entrar con Google para renovar el acceso."
              : "No pudimos abrir tu billetera. Podés volver a conectar con Cavos."}
          </Alert>
        )}
        {wallet?.address ? (
          <Stack component="dl" spacing={0.5} sx={{ m: 0 }}>
            <Typography component="dt" variant="subtitle2">
              Dirección pública de tu billetera
            </Typography>
            <Typography component="dd" sx={{ m: 0, overflowWrap: "anywhere" }}>
              {wallet.address}
            </Typography>
          </Stack>
        ) : (
          <p>
            {cavosPending
              ? "Conectando con Cavos…"
              : "Billetera aún no disponible para firmar."}
          </p>
        )}
        {wallet?.status && <p>Estado Cavos: {wallet.status}</p>}
        {!walletReady && !googleWallet && (
          <Button variant="contained" onClick={() => openModal()}>
            Abrir Cavos (sesión de billetera)
          </Button>
        )}
        {!walletReady && googleWallet && !isLoading && (
          <Button variant="contained" onClick={() => void signIn("google", { redirectTo: window.location.href })}>
            Renovar acceso con Google
          </Button>
        )}
        {isAuthenticated && !googleWallet && (
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await logout();
                setBalance(undefined);
                setUsdcActivation(undefined);
                setNotice("Sesión Cavos cerrada (la app puede seguir abierta).");
              } finally {
                setBusy(false);
              }
            }}
          >
            Cerrar sesión Cavos
          </Button>
        )}
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
          <Button variant="contained" color="primary" disabled={!walletReady || busy} onClick={link} sx={{ minHeight: 49 }}>
            Verificar billetera
          </Button>
          <Tooltip
            title="Cavos firma un mensaje de prueba para comprobar que controlás esta billetera. RESQ usa la firma para vincularla con tu perfil. Podés verificarla aunque tengas 0 USDC."
            describeChild
            arrow
            enterTouchDelay={0}
            leaveTouchDelay={12000}
          >
            <IconButton size="small" aria-label="Para qué sirve verificar la billetera">
              <span aria-hidden="true">ⓘ</span>
            </IconButton>
          </Tooltip>
        </Stack>
        <Button variant="outlined" disabled={!testnetWallet || busy} onClick={readBalance} sx={{ minHeight: 49 }}>
          Consultar saldo de prueba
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
          <Stack spacing={1}>
            {balance.xlm !== null && (
              <Typography>{balance.xlm} XLM de prueba</Typography>
            )}
            <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
              <Typography role="status">
                {balance.status === "ready"
                  ? `${balance.usdcAvailable} USDC de prueba disponibles`
                  : balanceMessages[balance.status]}
              </Typography>
              <IconButton
                aria-label="Información sobre USDC"
                aria-expanded={showUsdcHelp}
                aria-controls={usdcHelpId}
                size="small"
                onClick={() => setShowUsdcHelp(!showUsdcHelp)}
              >
                <span aria-hidden="true">ⓘ</span>
              </IconButton>
            </Stack>
            <Collapse in={showUsdcHelp} id={usdcHelpId}>
              <Alert severity="info" icon={false}>
                USDC es la moneda digital que RESQ usa para los donativos.
                Cada USDC equivale aproximadamente a un dólar. Activá USDC
                para que tu billetera pueda recibirlo. En Testnet, el saldo es
                de prueba y no tiene valor real.
              </Alert>
            </Collapse>
            {canActivateUsdc && (
              <Button
                variant="contained"
                disabled={busy || needsDeviceApproval}
                onClick={enableUsdc}
              >
                {activatingUsdc ? "Activando USDC…" : "Activar USDC de prueba"}
              </Button>
            )}
            {canActivateUsdc && needsDeviceApproval && (
              <Typography variant="body2">
                Aprobá este dispositivo en Cavos para continuar.
              </Typography>
            )}
            <Typography variant="caption" color="text.secondary">
              Última consulta {new Date(balance.observedAt).toLocaleString("es-CR")}
            </Typography>
            {usdcActivation && usdcActivation.address === balance.address && (
              <Button href={stellarExplorerTxUrl(usdcActivation.hash)}>
                Ver activación en Stellar Testnet
              </Button>
            )}
          </Stack>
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
      googleWallet={Boolean(session.cavosGoogleSubject)}
      getToken={getToken}
    />
  );
}
