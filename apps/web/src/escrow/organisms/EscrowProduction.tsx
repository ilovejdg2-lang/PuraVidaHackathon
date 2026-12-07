"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useCavos } from "@cavos/kit/react";
import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { getMyCampaign } from "../../campaigns/api";
import { useSessionProfile } from "../../auth/useSessionProfile";
import { SiteHeader } from "../../platform/organisms/SiteHeader";
import { analytics } from "../../lib/analytics";

type Build = { unsignedXdr: string; contractId: string; txHash: string };
type Receipt = { status: "ready" | "submitted"; contractId: string; txHash: string; ledger: number };
const apiBase = () => (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001") + "/v1";

async function action<T>(token: string, campaignId: string, step: string, body: unknown): Promise<T> {
  const response = await fetch(`${apiBase()}/campaigns/${campaignId}/custody/deploy/${step}`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body), cache: "no-store",
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({})) as { message?: string };
    throw new Error(error.message || `No se pudo ${step} el escrow (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function EscrowProduction() {
  const params = useSearchParams();
  const campaignId = params.get("campaignId") ?? "";
  const { token } = useSessionProfile();
  const { wallet, openModal } = useCavos();
  const [name, setName] = useState("");
  const [existingContract, setExistingContract] = useState<string | null>(null);
  const [admin, setAdmin] = useState("");
  const [approver, setApprover] = useState("");
  const [releaseSigner, setReleaseSigner] = useState("");
  const [disputeResolver, setDisputeResolver] = useState("");
  const [platform, setPlatform] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Receipt | null>(null);

  useEffect(() => {
    analytics.escrowView();
  }, []);

  useEffect(() => {
    if (!token || !campaignId) return;
    void getMyCampaign(token, campaignId).then((campaign) => {
      setName(campaign.name);
      setExistingContract(campaign.escrowContractId);
    })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Campaña no disponible"));
  }, [token, campaignId]);

  const fields = [
    { label: "Administrador", value: admin, set: setAdmin },
    { label: "Verificador independiente", value: approver, set: setApprover },
    { label: "Firmante de liberación", value: releaseSigner, set: setReleaseSigner },
    { label: "Responsable de disputas", value: disputeResolver, set: setDisputeResolver },
    { label: "Plataforma", value: platform, set: setPlatform },
  ];

  async function deploy(event: FormEvent) {
    event.preventDefault();
    if (!token || !campaignId || !wallet || wallet.chain !== "stellar") return;
    setBusy(true); setError("");
    try {
      if (wallet.status === "needs-device-approval") throw new Error("Aprobá tu dispositivo en Cavos");
      if (wallet.status === "undeployed") await wallet.create();
      const built = await action<Build>(token, campaignId, "prepare", {
        signer: wallet.address, admin, approver, releaseSigner, disputeResolver, platform,
      });
      const signedXdr = await wallet.signXdr(built.unsignedXdr);
      const receipt = await action<Receipt>(token, campaignId, "submit", { signedXdr });
      setResult(receipt);
      if (receipt.status === "ready") setExistingContract(receipt.contractId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo crear el escrow");
    } finally { setBusy(false); }
  }

  async function reconcile() {
    if (!token || !campaignId) return;
    setBusy(true); setError("");
    try {
      const receipt = await action<Receipt>(token, campaignId, "reconcile", {});
      setResult(receipt);
      if (receipt.status === "ready") setExistingContract(receipt.contractId);
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Confirmación pendiente"); }
    finally { setBusy(false); }
  }

  return <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
    <SiteHeader />
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Typography variant="h4">Crear escrow · Stellar Testnet</Typography>
        <Alert severity="info">Solo USDC de prueba. Creá tu campaña y designá tu billetera en Mi cuenta antes de firmar.</Alert>
        {!token && <Alert severity="warning">Iniciá sesión en <Link href="/cuenta">Mi cuenta</Link>.</Alert>}
        {!campaignId && <Alert severity="warning">Elegí una campaña desde <Link href="/organizacion/campanas">Mis campañas</Link>.</Alert>}
        {error && <Alert severity="error">{error}</Alert>}
        {result && <Alert severity={result.status === "ready" ? "success" : "info"}>
          {result.status === "ready" ? "Escrow creado y autorizado para donaciones" : "Enviado; falta confirmar el escrow"}:
          {" "}{result.contractId} · {result.txHash}
        </Alert>}
        {existingContract && <Alert severity="success">Esta campaña ya tiene escrow: {existingContract}</Alert>}
        <Button onClick={openModal} variant="outlined">{wallet?.address ?? "Conectar Cavos"}</Button>
        {campaignId && token && !existingContract && <Button onClick={() => void reconcile()} disabled={busy}>Comprobar creación pendiente</Button>}
        <Paper component="form" variant="outlined" onSubmit={(event) => void deploy(event)} sx={{ p: 3 }}>
          <Stack spacing={2}>
            <Typography variant="h6">{name || "Seleccioná tu campaña"}</Typography>
            <Typography variant="body2">Cada rol debe tener una billetera Stellar Testnet diferente.</Typography>
            {fields.map((field) => <TextField key={field.label} required fullWidth label={field.label} value={field.value}
              onChange={(event) => field.set(event.target.value)} />)}
            <Button type="submit" variant="contained" disabled={busy || !token || !campaignId || !wallet || !name || !!existingContract}>
              {busy ? "Preparando y confirmando…" : "Crear y firmar escrow"}
            </Button>
          </Stack>
        </Paper>
        <Button component={Link} href="/campanas">Ver campañas y donar</Button>
      </Stack>
    </Container>
  </Box>;
}
