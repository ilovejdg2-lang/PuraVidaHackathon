"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import type { MaterialContributionDetail } from "@humanitarian-platform/shared";
import { SiteHeader } from "../../../../../../../src/components/SiteHeader";
import { useSessionProfile } from "../../../../../../../src/auth/useSessionProfile";
import { getMyMaterialContribution } from "../../../../../../../src/materials/api";
import { QrLabel } from "../../../../../../../src/materials/QrLabel";
import { unitLabel } from "../../../../../../../src/materials/labels";

export default function LabelsPrintView({
  contributionId,
}: {
  contributionId: string;
}) {
  const { ready, session, token } = useSessionProfile();
  const [item, setItem] = useState<MaterialContributionDetail | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    const abort = new AbortController();
    void getMyMaterialContribution(token, contributionId, abort.signal)
      .then((detail) => {
        if (!abort.signal.aborted) setItem(detail);
      })
      .catch((cause) => {
        if (!abort.signal.aborted) {
          setError(
            cause instanceof Error ? cause.message : "No se pudo cargar",
          );
        }
      });
    return () => abort.abort();
  }, [token, contributionId]);

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
    } catch {
      setCopied(null);
      setError(
        "No se pudo copiar. Seleccioná el código a mano: " + code,
      );
    }
  }

  const backHref =
    "/cuenta/donativos/materiales/aportes/" +
    encodeURIComponent(contributionId);

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <Box sx={{ displayPrint: "none" }}>
        <SiteHeader />
      </Box>
      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Stack spacing={2} sx={{ displayPrint: "none", mb: 3 }}>
          <Typography variant="h4" component="h1">
            Etiquetas para tus paquetes
          </Typography>
          <Alert severity="info">
            En cada caja o bolsa tenés que identificar el paquete. Podés usar{" "}
            <strong>cualquiera de las dos opciones</strong> (no hace falta
            ambas):
            <Box component="ol" sx={{ mt: 1, mb: 0, pl: 2.5 }}>
              <li>
                <strong>Opción A — QR:</strong> imprimí esta hoja y pegá el QR
                en un lugar visible del paquete.
              </li>
              <li>
                <strong>Opción B — número:</strong> si no podés imprimir,
                escribí el código grande (ej.{" "}
                <Box component="span" sx={{ fontFamily: "monospace" }}>
                  PK-····-····
                </Box>
                ) con marcador en el paquete.
              </li>
            </Box>
            En el punto de acopio van a leer el QR o el número para registrar
            la recepción. El QR no es GPS ni prueba por sí solo que llegó.
          </Alert>
          {!ready && <Typography>Consultando sesión…</Typography>}
          {ready && !session && (
            <Button component={Link} href="/cuenta" variant="contained">
              Entrar en Mi cuenta
            </Button>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          {copied && (
            <Alert severity="success">Código copiado: {copied}</Alert>
          )}
          {item && item.packages.length > 0 && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Button variant="contained" onClick={() => window.print()}>
                Imprimir etiquetas
              </Button>
              <Button component={Link} href={backHref} variant="outlined">
                Volver al seguimiento
              </Button>
            </Stack>
          )}
          {item && item.packages.length === 0 && (
            <Alert
              severity="warning"
              action={
                <Button component={Link} href={backHref} color="inherit">
                  Ir al seguimiento
                </Button>
              }
            >
              Todavía no hay paquetes con código. En el seguimiento usá
              «Etiquetar lo pendiente en un paquete» y después volvé acá.
            </Alert>
          )}
        </Stack>

        {item?.packages.map((pkg, index) => (
          <Box
            key={pkg.id}
            sx={{
              border: "2px solid #111",
              color: "#111",
              bgcolor: "#fff",
              p: 2.5,
              mb: 3,
              pageBreakAfter: "always",
            }}
          >
            <Typography
              variant="overline"
              sx={{ letterSpacing: 1, display: "block" }}
            >
              Humanitarian Platform · Paquete {index + 1} de{" "}
              {item.packages.length}
            </Typography>

            <Typography
              variant="body2"
              sx={{ fontWeight: 700, mt: 1, mb: 0.5 }}
            >
              Pegá o escribí UNA de estas identificaciones:
            </Typography>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { sm: "center" }, my: 1.5 }}
            >
              <Box sx={{ flex: "0 0 auto" }}>
                <Typography variant="caption" sx={{ display: "block", mb: 0.5 }}>
                  A) Código QR
                </Typography>
                <QrLabel text={pkg.publicCode} size={180} />
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" sx={{ display: "block", mb: 0.5 }}>
                  B) Número para escribir a mano
                </Typography>
                <Typography
                  variant="h4"
                  component="p"
                  sx={{
                    fontFamily: "monospace",
                    fontWeight: 700,
                    letterSpacing: 1,
                    wordBreak: "break-all",
                    lineHeight: 1.2,
                    m: 0,
                  }}
                >
                  {pkg.publicCode}
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  sx={{ mt: 1, displayPrint: "none" }}
                  onClick={() => void copyCode(pkg.publicCode)}
                >
                  Copiar número
                </Button>
              </Box>
            </Stack>

            <Typography variant="body2" sx={{ mt: 1 }}>
              Aporte{" "}
              <Box component="span" sx={{ fontFamily: "monospace" }}>
                {item.publicCode}
              </Box>{" "}
              · {item.campaignName}
            </Typography>
            {item.point && (
              <Typography variant="body2">
                Entregar en: {item.point.name}. {item.point.address}
              </Typography>
            )}
            <Stack component="ul" sx={{ pl: 2, my: 1 }}>
              {pkg.contents.map((content) => (
                <li key={content.id}>
                  <Typography variant="body2">
                    {content.itemLabel}: {content.quantity}{" "}
                    {unitLabel(content.unit)}
                  </Typography>
                </li>
              ))}
            </Stack>
            <Typography
              variant="body2"
              sx={{
                mt: 1.5,
                fontWeight: 700,
                borderTop: "1px solid #ccc",
                pt: 1,
              }}
            >
              Colocá esta etiqueta (o el número escrito) en una parte visible
              del paquete.
            </Typography>
            <Typography variant="caption" sx={{ display: "block", mt: 0.5 }}>
              Si no podés imprimir, alcanza con escribir el número con letra
              clara. El código no incluye tu teléfono ni tu dirección.
              {item.demo ? " Dato ilustrativo de Testnet." : ""}
            </Typography>
          </Box>
        ))}
      </Container>
    </Box>
  );
}
