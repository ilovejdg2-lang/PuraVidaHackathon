"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useCavos } from "@cavos/kit/react";
import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from "@mui/material";
import { SiteHeader } from "../components/SiteHeader";
import { useSessionProfile } from "../auth/useSessionProfile";
import { updateCampaignEscrow } from "../campaigns/api";
import { fundPayload, USDC_ISSUER } from "./validation";

async function recordConfirmedContribution(
  token: string,
  campaignId: string,
  amount: string,
  txHash: string,
) {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/campaigns/${campaignId}/contributions`,
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        status: "confirmed",
        txHash,
        operationIndex: 0,
        demo: false,
      }),
    },
  );
  if (!response.ok) {
    throw new Error("No se pudo registrar el aporte confirmado en la campaña");
  }
}

type Build = { unsignedXdr: string; txHash: string; contractId?: string };
type Submitted = { txHash: string; ledger: number; contractId?: string; code?: string };

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`/api/escrow/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || data.error || data.title || `Error HTTP ${response.status}`);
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
      const build = await post<Build>("deploy", {
        campaignId, title, description, amount: goal, signer: signer.address,
        admin, approver, releaseSigner, disputeResolver, platform,
      });
      const receipt = await signAndSubmit(build);
      const id = receipt.contractId || build.contractId;
      if (!id) throw new Error(`Transacción ${receipt.txHash} confirmada, pero falta recuperar el contractId.`);
      setContractId(id);
      if (token && campaignId) {
        try {
          await updateCampaignEscrow(token, campaignId, {
            escrowStatus: "ready",
            escrowContractId: id,
          });
          setMessage(`Escrow creado y vinculado a la campaña: ${id}. Transacción ${receipt.txHash} (ledger ${receipt.ledger}).`);
          return;
        } catch {
          setMessage(`Escrow creado: ${id}. Transacción ${receipt.txHash}. No se pudo marcar la campaña automáticamente; usá “Marcar escrow listo” en Mis campañas.`);
          return;
        }
      }
      setMessage(`Escrow creado: ${id}. Transacción ${receipt.txHash} (ledger ${receipt.ledger}).`);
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
      if (token && campaignId) {
        try {
          await recordConfirmedContribution(
            token,
            campaignId,
            donation,
            receipt.txHash,
          );
          setMessage(
            `Aporte confirmado, bloqueado en el escrow y sumado al progreso de la campaña. Transacción ${receipt.txHash} (ledger ${receipt.ledger}).`,
          );
          return;
        } catch {
          setMessage(
            `Aporte confirmado en Stellar (${receipt.txHash}), pero no se pudo actualizar el progreso de la campaña.`,
          );
          return;
        }
      }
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
