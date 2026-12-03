/**
 * MUI theme from tokens SSOT (grayscale base).
 * Regenerated palette: tokens/generated/mui-palette.json ← pnpm tokens:build
 */
import { createTheme, type PaletteOptions } from "@mui/material/styles";
import muiPalette from "./generated/mui-palette.json";

export const grayscaleTheme = createTheme({
  palette: muiPalette.palette as PaletteOptions,
  shape: muiPalette.shape,
  typography: {
    fontFamily: "ui-sans-serif, system-ui, sans-serif",
  },
});
