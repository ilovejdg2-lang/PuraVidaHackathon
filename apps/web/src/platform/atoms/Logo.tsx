import { Box } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";

/**
 * Átomo de marca CORA: colibrí naranja + wordmark "cora" (Momo Signature, bold,
 * naranja). Reutilizable en header, boot/loading y auth. Props controlan el
 * tamaño del isotipo (birdWidth) y del texto (textFontSize).
 */
/** Valor dimensionable, pudiendo ser un objeto responsive `{ xs, sm, … }`. */
type ResponsiveSize = number | string | { [breakpoint: string]: number | string };

export function Logo({
  birdWidth = 48,
  textFontSize = 33,
  sx,
}: {
  birdWidth?: ResponsiveSize;
  textFontSize?: ResponsiveSize;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1.25,
        ...sx,
      }}
    >
      <Box
        component="img"
        src="/brand/hummingbird-orange.svg"
        alt=""
        width={1400}
        height={960}
        sx={{ display: "block", width: birdWidth, height: "auto", objectFit: "contain", flexShrink: 0 }}
      />
      <Box
        component="span"
        sx={{
          fontFamily: "var(--font-momo), 'Momo Signature', cursive",
          fontWeight: 700,
          color: "primary.main",
          fontSize: textFontSize,
          lineHeight: 1,
          letterSpacing: 0,
        }}
      >
        cora
      </Box>
    </Box>
  );
}
