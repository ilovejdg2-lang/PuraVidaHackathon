import { Box } from "@mui/material";

/** Site-wide Testnet notice from the approved CORA frame. Server-safe markup. */
export function TestnetBanner() {
  return (
    <Box
      component="aside"
      role="note"
      aria-label="Entorno de pruebas"
      sx={{
        bgcolor: "background.default",
        color: "secondary.main",
        px: 2,
        py: "6px",
        textAlign: "center",
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.04em",
        lineHeight: 1.3,
      }}
    >
      ENTORNO DE PRUEBAS&nbsp;&nbsp;·&nbsp;&nbsp;STELLAR TESTNET
    </Box>
  );
}
