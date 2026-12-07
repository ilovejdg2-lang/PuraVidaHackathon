import { createTheme, type PaletteOptions } from "@mui/material/styles";
import { borderRadius, palette } from "./tokens";

/**
 * Tema del pitch = tema activo de `apps/web` (CORA), derivado del SSOT
 * `design/tokens.json`:
 *  - Anton para títulos (display condensado de marca).
 *  - Inter para texto y UI.
 *  - Esquinas rectas (`shape.radius.sm` = 0), botones planos y sin ripple.
 * Los tonos (arena/durazno/agua/arcilla) entran como roles `tonal.*`.
 */
const heading = "Anton, 'Arial Narrow', sans-serif";
const body = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";

const calmMotion =
  "background-color 180ms ease, color 180ms ease, border-color 180ms ease";

export const theme = createTheme({
  palette: palette as PaletteOptions,
  shape: { borderRadius },
  typography: {
    fontFamily: body,
    h1: { fontFamily: heading, fontWeight: 400, fontSize: "4.5rem", lineHeight: 1 },
    h2: { fontFamily: heading, fontWeight: 400, fontSize: "3rem", lineHeight: 1.05 },
    h3: { fontFamily: heading, fontWeight: 400, fontSize: "2.25rem", lineHeight: 1.1 },
    h4: { fontFamily: heading, fontWeight: 400, fontSize: "1.75rem", lineHeight: 1.15 },
    h5: { fontFamily: heading, fontWeight: 400, fontSize: "1.5rem", lineHeight: 1.2 },
    h6: { fontFamily: heading, fontWeight: 400, fontSize: "1.25rem", lineHeight: 1.25 },
    subtitle1: { fontWeight: 600, lineHeight: 1.4 },
    subtitle2: { fontFamily: body, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" },
    body1: { fontWeight: 400, fontSize: "1.125rem", lineHeight: 1.6 },
    body2: { fontWeight: 400, fontSize: "1rem", lineHeight: 1.55 },
    caption: { fontWeight: 400, fontSize: "0.875rem", letterSpacing: "0.02em" },
    button: { fontFamily: body, fontWeight: 600, textTransform: "none" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { backgroundColor: palette.background.default } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true, disableRipple: true },
      styleOverrides: {
        root: {
          borderRadius,
          boxShadow: "none",
          textTransform: "none",
          fontWeight: 600,
          transition: calmMotion,
          "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          "&:hover": { boxShadow: "none" },
        },
        outlined: ({ theme }) => ({
          borderColor: theme.palette.text.primary,
          backgroundColor: theme.palette.background.paper,
          color: theme.palette.text.primary,
          "&:hover": {
            borderColor: theme.palette.text.primary,
            backgroundColor: theme.palette.background.default,
          },
        }),
      },
      variants: [
        {
          props: { variant: "contained", color: "primary" },
          style: ({ theme }) => ({
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            "&:hover": {
              backgroundColor: theme.palette.secondary.main,
              color: theme.palette.secondary.contrastText,
            },
          }),
        },
      ],
    },
  },
});
