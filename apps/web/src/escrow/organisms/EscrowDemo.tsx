"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useCavos } from "@cavos/kit/react";
import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from "@mui/material";
import { SiteHeader } from "../../platform/organisms/SiteHeader";
import { useSessionProfile } from "../../auth/useSessionProfile";
import { updateCampaignEscrow } from "../../campaigns/api";
import { fundPayload, USDC_ISSUER } from "@humanitarian-platform/shared";
import { proxyBase } from "../../lib/api-config";

type Build = { unsignedXdr: string; txHash: string; contractId?: string };
type Submitted = { txHash: string; ledger: number; contractId?: string; code?: string };

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${proxyBase()}/api/escrow/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    const text = data.message || data.detail || data.error || data.title;
    throw new Error(typeof text === "string" && text.trim() ? text : `Error HTTP ${response.status}`);
  }
  return data as T;
}

export function EscrowDemo() {
  const params = useSearchParams();
  const { token } = useSessionProfile();
  const { wallet, openModal, isAuthenticated, logout } = useCavos();
  const [campaignId, setCampaignId] = useState(
    () => params.get("campaignId") ?? "",
  );
  const [title, setTitle] = useState(() => params.get("title") ?? "");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState(() => params.get("goal") ?? "");
  const [admin, setAdmin] = useState("");
  const [approver, setApprover] = useState("");
  const [releaseSigner, setReleaseSigner] = useState("");
  const [disputeResolver, setDisputeResolver] = useState("");
  const [platform, setPlatform] = useState("");
  const [contractId, setContractId] = useState(
    () => params.get("contractId") ?? "",
  );
  const [donation, setDonation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function readyWallet() {
    if (!wallet || wallet.chain !== "stellar") throw new Error("Conecta una billetera Stellar con Cavos.");
    if (wallet.status === "needs-device-approval") throw new Error("Aprueba este dispositivo en Cavos antes de firmar.");
    if (wallet.status === "undeployed") await wallet.create();
    return wallet;
  }

  async function signAndSubmit(build: Build): Promise<Submitted> {
    const signer = await readyWallet();
    const signedXdr = await signer.signXdr(build.unsignedXdr);
    const result = await post<Submitted>("submit", { signedXdr });
    if (!result.txHash || !Number.isInteger(result.ledger)) throw new Error("No se confirmó la transacción en Stellar.");
    return result;
  }

  async function execute(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    setError("");
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Error inesperado."); }
    finally { setBusy(false); }
  }

  function deploy(event: FormEvent) {
    event.preventDefault();
    void execute(async () => {
      const signer = await readyWallet();
      if (token && campaignId) {
        try {
          await updateCampaignEscrow(token, campaignId, {
            escrowStatus: "preparing",
          });
        } catch {
          /* continuar: el deploy on-chain no depende de este paso */
        }
      }
      try {
        const build = await post<Build>("deploy", {
          campaignId, title, description, amount: goal, signer: signer.address,
          admin, approver, releaseSigner, disputeResolver, platform,
        });
        const receipt = await signAndSubmit(build);
        const id = receipt.contractId || build.contractId;
        if (!id) throw new Error(`Transacción ${receipt.txHash} confirmada, pero falta recuperar el contractId. Consultá el explorador con el hash antes de reintentar el deploy.`);
        setContractId(id);
        if (token && campaignId) {
          try {
            await updateCampaignEscrow(token, campaignId, {
              escrowStatus: "ready",
              escrowContractId: id,
              authorizeDonationTarget: true,
            });
            setMessage(`Escrow creado, vinculado y autorizado para donaciones: ${id}. Transacción ${receipt.txHash} (ledger ${receipt.ledger}).`);
            return;
          } catch (linkError) {
            setMessage(
              `Escrow creado: ${id}. Transacción ${receipt.txHash}. ` +
                (linkError instanceof Error ? linkError.message : "No se pudo marcar la campaña.") +
                " No reintentés el deploy: usá “Marcar escrow listo” / autorizá destino en Mis campañas.",
            );
            return;
          }
        }
        setMessage(`Escrow creado: ${id}. Transacción ${receipt.txHash} (ledger ${receipt.ledger}).`);
      } catch (cause) {
        if (token && campaignId) {
          try {
            await updateCampaignEscrow(token, campaignId, {
              escrowStatus: "failed",
            });
          } catch {
            /* conservar el error original */
          }
        }
        throw cause;
      }
    });
  }

  function fund(event: FormEvent) {
    event.preventDefault();
    void execute(async () => {
      const signer = await readyWallet();
      const payload = fundPayload({ contractId, signer: signer.address, amount: donation });
      // Cavos's sponsored account needs the USDC trustline before it can hold test tokens.
      await signer.addTrustline({ code: "USDC", issuer: USDC_ISSUER });
      const build = await post<Build>("fund", { ...payload, amount: donation });
      const receipt = await signAndSubmit(build);
      setMessage(`Aporte confirmado y bloqueado en el escrow. Transacción ${receipt.txHash} (ledger ${receipt.ledger}).`);
    });
  }

  const field = (label: string, value: string, setter: (value: string) => void) => (
    <TextField required fullWidth size="small" label={label} value={value} onChange={(event) => setter(event.target.value)} />
  );

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
    <SiteHeader />
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Typography variant="h4">Custodia de fondos · Stellar Testnet</Typography>
        <Alert severity="warning">Piloto técnico: solo USDC de prueba. Las campañas viven en el módulo de gestión; este flujo prepara o fondea el escrow asociado.</Alert>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
            <Typography>{isAuthenticated ? `Billetera: ${wallet?.address ?? "conectando"}` : "Conecta la billetera de la organización o donante"}</Typography>
            <Button onClick={isAuthenticated ? () => void logout() : openModal}>{isAuthenticated ? "Salir" : "Conectar Cavos"}</Button>
          </Stack>
        </Paper>
        <Paper component="form" onSubmit={deploy} variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h6">1. Crear escrow (firma la organización)</Typography>
            {field("ID único de campaña", campaignId, setCampaignId)}
            {field("Nombre de la campaña", title, setTitle)}
            {field("Descripción", description, setDescription)}
            {field("Meta USDC", goal, setGoal)}
            {field("Administrador (billetera distinta de la organización)", admin, setAdmin)}
            {field("Verificador independiente", approver, setApprover)}
            {field("Firmante de liberación", releaseSigner, setReleaseSigner)}
            {field("Responsable independiente de disputas", disputeResolver, setDisputeResolver)}
            {field("Billetera de la plataforma (sin comisión)", platform, setPlatform)}
            <Button type="submit" variant="contained" disabled={!isAuthenticated || busy}>Crear y firmar escrow</Button>
          </Stack>
        </Paper>
        <Paper component="form" onSubmit={fund} variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h6">2. Donar (firma cada donante)</Typography>
            <Typography color="text.secondary">Para aportar desde otra billetera, cierra sesión y conecta la del donante. Necesita USDC de prueba del emisor {USDC_ISSUER}.</Typography>
            {field("ID del escrow (C...)", contractId, setContractId)}
            {field("Monto USDC", donation, setDonation)}
            <Button type="submit" variant="contained" disabled={!isAuthenticated || busy}>Depositar y bloquear</Button>
          </Stack>
        </Paper>
        {busy && <Typography>Preparando, firmando y esperando confirmación…</Typography>}
        {error && <Alert severity="error">{error}</Alert>}
        {message && <Alert severity="success">{message}</Alert>}
        <Box><Typography variant="caption">No se habilitan solicitudes de liberación ni desembolsos en esta fase.</Typography></Box>
      </Stack>
    </Container>
    </Box>
  );
}
