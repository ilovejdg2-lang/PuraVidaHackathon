"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useCavos } from "@cavos/kit/react";
import { Alert, Box, Button, Checkbox, Container, FormControl, FormControlLabel, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography } from "@mui/material";
import { useSessionProfile } from "../../../../../src/auth/useSessionProfile";
import { SiteHeader } from "../../../../../src/platform/organisms/SiteHeader";
import { custodyAction, createEvidence, listDisbursements, listSuppliers, uploadCustodyEvidence,
  type CustodyBalances, type CustodyBuild, type CustodyResult, type Disbursement, type Evidence, type Supplier } from "../../../../../src/transparency/api";

type AutoReleaseStatus = { enabled: boolean; status?: string; approvalHash?: string | null;
  releaseHash?: string | null; error?: string | null };

export default function CustodyView() {
  const { id } = useParams<{ id: string }>();
  const { token } = useSessionProfile();
  const { wallet, openModal } = useCavos();
  const [items, setItems] = useState<Disbursement[]>([]);
  const [evidences, setEvidences] = useState<Evidence[]>([]);
  const [balances, setBalances] = useState<CustodyBalances | null>(null);
  const [autoRelease, setAutoRelease] = useState<AutoReleaseStatus | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [justification, setJustification] = useState("");
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierOrgId, setSupplierOrgId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!id || !token) return;
    const controller = new AbortController();
    void custodyAction<AutoReleaseStatus>(token, id, "auto-release").then(async (auto) => {
      if (controller.signal.aborted) return;
      setAutoRelease(auto);
      if (auto.enabled) {
        const amounts = await custodyAction<CustodyBalances>(token, id, "balances");
        if (!controller.signal.aborted) setBalances(amounts);
        return;
      }
      const [releases, evidence, amounts, supplierList] = await Promise.all([
        listDisbursements(id, controller.signal), custodyAction<Evidence[]>(token, id, "evidences"),
        custodyAction<CustodyBalances>(token, id, "balances"), listSuppliers(controller.signal),
      ]);
      if (!controller.signal.aborted) {
        setItems(releases); setEvidences(evidence); setBalances(amounts); setSuppliers(supplierList);
      }
    }).catch((cause) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "No se pudieron cargar los datos");
    });
    return () => controller.abort();
  }, [id, token, reload]);

  useEffect(() => {
    if (!autoRelease?.enabled) return;
    const timer = setInterval(() => setReload((value) => value + 1), 30_000);
    return () => clearInterval(timer);
  }, [autoRelease?.enabled]);

  async function run(task: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await task(); setReload((value) => value + 1); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Operación fallida"); }
    finally { setBusy(false); }
  }

  async function sign(build: CustodyBuild): Promise<string> {
    if (!wallet || wallet.chain !== "stellar") throw new Error("Conectá la billetera Stellar autorizada con Cavos");
    if (wallet.status === "needs-device-approval") throw new Error("Aprobá el dispositivo en Cavos");
    if (wallet.status === "undeployed") await wallet.create();
    return wallet.signXdr(build.unsignedXdr);
  }

  const address = wallet?.chain === "stellar" ? wallet.address : null;
  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4">Verificación y liberación del escrow</Typography>
          <Typography>Solo Stellar Testnet pública.</Typography>
          {!autoRelease?.enabled && <><Typography>Billetera: {address ?? "sin conectar"}</Typography>
            <Button variant="outlined" onClick={openModal}>Conectar Cavos</Button></>}
          {balances && <Alert severity="info">Disponible: {balances.available} USDC · Liberado: {balances.disbursed} USDC</Alert>}
          {autoRelease?.enabled && <Alert severity={autoRelease.status === "confirmed" ? "success" : autoRelease.error ? "warning" : "info"}>
            Demo Testnet: aprobación y liberación automáticas, sin revisión de evidencia. Estado: {autoRelease.status}.
            {autoRelease.approvalHash && <> Aprobación: {autoRelease.approvalHash}.</>}
            {autoRelease.releaseHash && <> Liberación: {autoRelease.releaseHash}.</>}
            {autoRelease.error && <> Último error: {autoRelease.error}.</>}
          </Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
          {!token && <Alert severity="warning">Iniciá sesión para ver y gestionar las solicitudes.</Alert>}

          {!autoRelease?.enabled && <><Paper variant="outlined" sx={{ p: 3 }}>
            <Stack spacing={2} component="form" onSubmit={(event) => {
              event.preventDefault();
              if (!token) return;
              void run(async () => {
                if (file) await uploadCustodyEvidence(token, id, title, description, file);
                else if (url) await createEvidence(token, id, { title, description, fileKind: "link", publicUrl: url,
                  visibility: "private", reviewStatus: "submitted" });
                else throw new Error("Subí un archivo o ingresá un enlace HTTPS");
                setTitle(""); setDescription(""); setUrl(""); setFile(null);
                setNotice("Evidencia registrada para revisión.");
              });
            }}>
              <Typography variant="h6">1. Adjuntar evidencia</Typography>
              <Typography variant="body2">Subí un JPEG, PNG o PDF (máximo 5 MB) de forma privada, o agregá un enlace HTTPS. Los enlaces externos pueden ser visibles para quien los aloja.</Typography>
              <TextField label="Título" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <TextField label="Descripción" value={description} onChange={(e) => setDescription(e.target.value)} required />
              <Button component="label" variant="outlined">{file ? file.name : "Elegir documento o foto"}
                <input type="file" hidden accept="image/jpeg,image/png,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </Button>
              <TextField label="O enlace HTTPS del documento o foto" value={url} onChange={(e) => setUrl(e.target.value)} />
              <Button type="submit" disabled={!token || busy}>Registrar evidencia</Button>
            </Stack>
          </Paper>

          <Paper variant="outlined" sx={{ p: 3 }}>
            <Stack spacing={2} component="form" onSubmit={(event) => {
              event.preventDefault();
              if (!token) return;
              void run(async () => {
                await custodyAction(token, id, "releases", { justification, evidenceIds: selected, supplierOrgId: supplierOrgId || undefined });
                setJustification(""); setSelected([]); setSupplierOrgId(""); setNotice("Solicitud registrada; falta aprobación independiente.");
              });
            }}>
              <Typography variant="h6">2. Solicitar desembolso total</Typography>
              <TextField label="Justificación (mínimo 20 caracteres)" multiline minRows={3} required value={justification}
                onChange={(e) => setJustification(e.target.value)} />
              <FormControl fullWidth>
                <InputLabel id="supplier-label">Destinatario (opcional)</InputLabel>
                <Select labelId="supplier-label" label="Destinatario (opcional)" value={supplierOrgId}
                  onChange={(e) => setSupplierOrgId(e.target.value)}>
                  <MenuItem value="">Custodia de la organización (cuenta general)</MenuItem>
                  {suppliers.map((supplier) => (
                    <MenuItem key={supplier.id} value={supplier.id}>{supplier.name} · Proveedor verificado</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Typography variant="body2">Si elegís un proveedor aprobado, se registra como destinatario del earmark. El pago on-chain sigue cayendo en la custodia; la aprobación de la organización lo habilita.</Typography>
              {evidences.filter((item) => !item.disbursementId && item.reviewStatus !== "rejected").map((item) => (
                <FormControlLabel key={item.id} control={<Checkbox checked={selected.includes(item.id)}
                  onChange={(event) => setSelected((values) => event.target.checked ? [...values, item.id] : values.filter((v) => v !== item.id))} />}
                  label={`${item.title} (${item.reviewStatus})`} />
              ))}
              <Button type="submit" disabled={!token || busy || selected.length === 0 || justification.trim().length < 20}>Solicitar revisión</Button>
            </Stack>
          </Paper>

          {items.filter((item) => !item.demo).map((item) => (
            <Paper key={item.id} variant="outlined" sx={{ p: 3 }}>
              <Stack spacing={1}>
                <Typography variant="h6">{item.amount} USDC · {item.status}</Typography>
                <Typography>{item.justification}</Typography>
                <Typography variant="body2">Beneficiario: {item.recipientLabel}</Typography>
                {item.recipientOrgId && (
                  <Typography variant="body2">Destinatario: proveedor aprobado · billetera {item.recipientWallet}. El pago on-chain llega a la custodia; este earmark documenta al proveedor.</Typography>
                )}
                {evidences.filter((evidence) => evidence.disbursementId === item.id).map((evidence) => (
                  <Typography key={evidence.id} variant="body2">Evidencia: {evidence.title} · {evidence.description}{" "}
                    {evidence.publicUrl && <a href={evidence.publicUrl} target="_blank" rel="noopener noreferrer">Ver documento/foto</a>}
                  </Typography>
                ))}
                {(item.status === "requested" || item.status === "in_review") && <>
                  <Button disabled={!token || !address || busy} onClick={() => void run(async () => {
                    const built = await custodyAction<CustodyBuild>(token!, id, `releases/${item.id}/approval/prepare`, { address });
                    const signedXdr = await sign(built);
                    const result = await custodyAction<CustodyResult>(token!, id, `releases/${item.id}/approval/submit`, { signedXdr });
                    setNotice(`Aprobación enviada: ${result.txHash}. Esperá la confirmación de Stellar.`);
                  })}>Verificador: firmar aprobación</Button>
                  <Button disabled={!token || !address || busy} onClick={() => void run(async () => {
                    await custodyAction(token!, id, `releases/${item.id}/review`, { address });
                    setNotice("Aprobación comprobada en Stellar. Listo para liberar.");
                  })}>Comprobar aprobación</Button>
                </>}
                {item.status === "approved" && <Button disabled={!token || !address || busy} onClick={() => void run(async () => {
                  const built = await custodyAction<CustodyBuild>(token!, id, `releases/${item.id}/prepare`, { address });
                  const signedXdr = await sign(built);
                  const result = await custodyAction<CustodyResult>(token!, id, `releases/${item.id}/submit`, { signedXdr });
                  setNotice(`Liberación ${result.status}: ${result.txHash}`);
                })}>Firmante: autorizar y liberar</Button>}
                {item.status === "submitted" && <Button disabled={!token || busy} onClick={() => void run(async () => {
                  await custodyAction(token!, id, `releases/${item.id}/reconcile`, {});
                  setNotice("Liberación confirmada en Stellar.");
                })}>Comprobar liberación pendiente</Button>}
              </Stack>
            </Paper>
          ))}</>}
        </Stack>
      </Container>
    </Box>
  );
}
