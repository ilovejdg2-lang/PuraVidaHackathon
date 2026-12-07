import type { tonal } from "./tokens";

type TonalPalette = typeof tonal;

declare module "@mui/material/styles" {
  interface Palette {
    tonal: TonalPalette;
  }
  interface PaletteOptions {
    tonal?: TonalPalette;
  }
}
