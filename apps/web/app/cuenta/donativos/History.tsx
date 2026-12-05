"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Container, Stack, Typography } from "@mui/material";
import { useSearchParams } from "next/navigation";
import { useSessionProfile } from "../../../src/auth/useSessionProfile";
import { api } from "../api";

type Donation = {
  id: string;
  campaignId: string;
  campaign: string;
  organization: string;
  amount: string;
  status: string;
  hash: string | null;
  address: string;
  contractId: string;
  confirmedAt: string | null;
  createdAt: string;
  explorerUrl: string | null;
  ledger: string | null;
};
type Page = {
  items: Donation[];
  totalConfirmed: string;
  nextCursor: string | null;
};
const statusLabel: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  failed: "Fallido",
  refunded: "Devuelto",
};

function DonationHistory({ token }: { token: string }) {
  const receiptId = useSearchParams().get("recibo");
  const [page, setPage] = useState<Page>();
  const [receipt, setReceipt] = useState<Donation>();
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    const query = receiptId
      ? api<Donation>(
          "me/donations/" + encodeURIComponent(receiptId) + "/receipt",
          token,
          undefined,
          abort.signal,
        ).then((value) => {
          if (!abort.signal.aborted) setReceipt(value);
        })
      : api<Page>("me/donations", token, undefined, abort.signal).then(
          (value) => {
            if (!abort.signal.aborted) setPage(value);
          },
        );
    void query.catch(() => {
      if (!abort.signal.aborted)
        setError("No se pudo consultar el recurso solicitado.");
    });
    return () => abort.abort();
  }, [token, receiptId, revision]);

  async function advance(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch {
      setError("No se pudo actualizar el historial.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {receiptId && receipt?.id === receiptId && (
        <article>
          <Typography variant="h5" component="h2">
            Comprobante de donativo
          </Typography>
          <p>Stellar Testnet · Sin valor fiscal</p>
          <p>
            {receipt.campaign} · {receipt.organization}
          </p>
          <p>
            {receipt.amount} USDC · {statusLabel[receipt.status]}
          </p>
          <p>
            Confirmación:{" "}
            {receipt.confirmedAt
              ? new Date(receipt.confirmedAt).toLocaleString("es-CR")
              : ""}
          </p>
          <p>Donativo: {receipt.id}</p>
          <p style={{ overflowWrap: "anywhere" }}>
            Billetera: {receipt.address}
          </p>
          <p style={{ overflowWrap: "anywhere" }}>
            Escrow: {receipt.contractId}
          </p>
          <p style={{ overflowWrap: "anywhere" }}>
            Transacción: {receipt.hash}
          </p>
          {receipt.explorerUrl && (
            <a href={receipt.explorerUrl}>Ver en el explorador</a>
          )}
          <Stack direction="row" sx={{ displayPrint: "none" }}>
            <Button onClick={() => window.print()}>Imprimir</Button>
            <Button href="/cuenta/donativos">Volver al historial</Button>
          </Stack>
        </article>
      )}
      {!receiptId && page && (
        <>
          <Typography>
            Total confirmado: {page.totalConfirmed} USDC Testnet
          </Typography>
          {!page.items.length && (
            <Typography>No hay donativos registrados.</Typography>
          )}
          <Stack component="ul" spacing={2} sx={{ pl: 3 }}>
            {page.items.map((item) => (
              <li key={item.id}>
                <Typography>
                  {item.campaign} · {item.amount} USDC ·{" "}
                  {statusLabel[item.status]}
                </Typography>
                <Typography>
                  {new Date(item.confirmedAt ?? item.createdAt).toLocaleString(
                    "es-CR",
                  )}
                </Typography>
                {item.explorerUrl && (
                  <Button href={item.explorerUrl}>Transacción</Button>
                )}
                {item.ledger && (
                  <Button href={"/cuenta/donativos?recibo=" + item.id}>
                    Comprobante
                  </Button>
                )}
                {item.hash && item.status === "pending" && (
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void advance(async () => {
                        await api(
                          "campaigns/" + item.campaignId + "/contributions",
                          token,
                          { donationId: item.id },
                        );
                        refresh((value) => value + 1);
                      })
                    }
                  >
                    Consultar confirmación
                  </Button>
                )}
              </li>
            ))}
          </Stack>
          {page.nextCursor && (
            <Button
              disabled={busy}
              onClick={() =>
                void advance(async () => {
                  const next = await api<Page>(
                    "me/donations?cursor=" + page.nextCursor,
                    token,
                  );
                  setPage({ ...next, items: [...page.items, ...next.items] });
                })
              }
            >
              Ver más
            </Button>
          )}
        </>
      )}
    </Stack>
  );
}

export default function History() {
  const { ready, session, token } = useSessionProfile();
  return (
    <Container maxWidth="sm" sx={{ py: 5 }}>
      <Typography
        variant="h4"
        component="h1"
        sx={{ mb: 3, displayPrint: "none" }}
      >
        Mis donativos
      </Typography>
      {!ready && <p>Consultando sesión…</p>}
      {ready && !session && <Button href="/cuenta">Entrar en Mi cuenta</Button>}
      {token && session && (
        <DonationHistory key={session.user.id} token={token} />
      )}
    </Container>
  );
}
