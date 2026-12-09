"use client";

import { Box, Typography } from "@mui/material";
import { ContributeOption } from "./ContributeOption";
import { typeMaskSx, maskY } from "../landingMotion";
import { gutter } from "../homeLayout";

export type ContributeCardsProps = {
  donateHref: string;
  materialHref: string;
};

export function ContributeCards({ donateHref, materialHref }: ContributeCardsProps) {
  return (
    <Box sx={{ px: gutter, pt: { xs: 6, lg: 8 }, pb: { xs: 2, lg: 4 } }}>
      <Box component="h2" sx={{ ...typeMaskSx, m: 0, mb: 4 }}>
        <Typography component="span" variant="h2" sx={{ display: "block", m: 0, fontSize: { xs: 34, lg: 46 }, lineHeight: 1, ...maskY("entry 0% cover 30%") }}>
          DOS FORMAS DE APORTAR
        </Typography>
      </Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: { xs: 2, md: "28px" },
        }}
      >
        <ContributeOption
          title="Doná fondos"
          body="Consultá el monto y revisá el envío con Stellar Testnet y Cavos."
          href={donateHref}
          linkLabel="Ver un ejemplo de donación"
          surface="primary"
          clipSide="left"
        />
        <ContributeOption
          title="Aportá materiales"
          body="Elegí los recursos solicitados y coordiná un punto de recepción."
          href={materialHref}
          linkLabel="Ver un ejemplo de aporte"
          surface="default"
          clipSide="right"
        />
      </Box>
    </Box>
  );
}
