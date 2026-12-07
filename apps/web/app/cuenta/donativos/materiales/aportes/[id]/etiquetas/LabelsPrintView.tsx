"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MaterialContributionDetail } from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../../../../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../../../../../src/platform/organisms/SiteHeader";
import { useSessionProfile } from "../../../../../../../src/auth/useSessionProfile";
import { getMyMaterialContribution } from "../../../../../../../src/materials/api";
import { QrLabel } from "../../../../../../../src/materials/atoms/QrLabel";
import { unitLabel } from "../../../../../../../src/materials/labels";

export default function LabelsPrintView({
  contributionId,
}: {
  contributionId: string;
}) {
  const { ready, session, token } = useSessionProfile();
  const pathname = usePathname();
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
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden", "@media print": { bgcolor: "#fff" } }}>
      <Box sx={{ displayPrint: "none" }}>
        <SiteHeader />
      </Box>
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 960, mx: "auto" }}>
        <Stack spacing={2} sx={{ displayPrint: "none", mb: 3 }}>
          <Typography sx={{ color: "secondary.main", fontWeight: 600, fontSize: 13, letterSpacing: 0.6 }}>
            MI CUENTA
          </Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: 36, sm: 48, md: 56 } }}>
            ETIQUETAS
          </Typography>
          {item && (
            <Typography color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
              {item.publicCode} · {item.campaignName}
            </Typography>
          )}
          <Alert severity="info">
            Identificá cada paquete con el QR o con el número. No hace falta usar ambos.
            Imprimí esta hoja y pegá el QR, o escribí el código con marcador.
            En el punto de acopio leen una de las dos opciones. El QR no es GPS.
          </Alert>
          {!ready && <CoraLoading message={CORA_LOADING.info} />}
          {ready && !session && (
            <Button
              component={Link}
              href={"/cuenta?next=" + encodeURIComponent(pathname)}
              variant="contained"
              color="primary"
              sx={{ minHeight: 49, alignSelf: "flex-start" }}
            >
              Entrar en Mi cuenta
            </Button>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          {copied && <Alert severity="success">Código copiado: {copied}</Alert>}
          {item && item.packages.length > 0 && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Button variant="contained" color="primary" onClick={() => window.print()} sx={{ minHeight: 49 }}>
                Imprimir etiquetas
              </Button>
              <Button component={Link} href={backHref} variant="outlined" sx={{ minHeight: 49 }}>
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
              border: "2px solid #191919",
              color: "#191919",
              bgcolor: "#fff",
              p: { xs: 2, sm: 3 },
              mb: 3,
              pageBreakAfter: "always",
              breakInside: "avoid",
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Box component="img" src="/brand/hummingbird-black.svg" alt="" sx={{ width: 28, height: 28 }} />
              <Typography sx={{ fontFamily: "var(--font-anton), Impact, sans-serif", fontSize: 28 }}>
                CORA
              </Typography>
            </Stack>
            <Typography sx={{ mt: 1, fontWeight: 600, fontSize: 13 }}>
              Paquete {index + 1} de {item.packages.length}
            </Typography>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { sm: "center" }, my: 2 }}
            >
              <Box>
                <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Código QR</Typography>
                <QrLabel text={pkg.publicCode} size={180} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Número</Typography>
                <Typography
                  component="p"
                  sx={{
                    fontFamily: "monospace",
                    fontWeight: 700,
                    fontSize: { xs: 22, sm: 28 },
                    letterSpacing: 1,
                    overflowWrap: "anywhere",
                    lineHeight: 1.2,
                    m: 0,
                    color: "#191919",
                  }}
                >
                  {pkg.publicCode}
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  sx={{ mt: 1, displayPrint: "none", borderRadius: 0, color: "#191919", borderColor: "#191919" }}
                  onClick={() => void copyCode(pkg.publicCode)}
                >
                  Copiar número
                </Button>
              </Box>
            </Stack>
            <Typography>
              Aporte <Box component="span" sx={{ fontFamily: "monospace" }}>{item.publicCode}</Box> · {item.campaignName}
            </Typography>
            {item.point && (
              <Typography>Entregar en: {item.point.name}. {item.point.address}</Typography>
            )}
            <Stack component="ul" sx={{ pl: 2, my: 1 }}>
              {pkg.contents.map((content) => (
                <Typography component="li" key={content.id}>
                  {content.itemLabel}: {content.quantity} {unitLabel(content.unit)}
                </Typography>
              ))}
            </Stack>
            <Typography sx={{ mt: 1.5, fontWeight: 700, borderTop: "1px solid #191919", pt: 1 }}>
              Colocá esta etiqueta, o el número escrito, en una parte visible del paquete.
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              Si no podés imprimir, alcanza con escribir el número con letra clara.
              El código no incluye tu teléfono ni tu dirección.
              {item.demo ? " Dato ilustrativo de Testnet." : ""}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
