import { createTheme } from "@mui/material/styles";

// Tipografía y paleta derivadas del "Taste Skill" (design-taste-frontend)
// + lista de identidad CORA en design/tokens.json.
// Tipo de página: software (neo-grotesk, exacto, calmado).
const fontFamily =
  '"Host Grotesk", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#FF6743", contrastText: "#191919" },
    secondary: { main: "#BD4831", contrastText: "#F9F8F3" },
    background: { default: "#EFEFE7", paper: "#FFFFFF" },
    text: { primary: "#191919", secondary: "#5C544A" },
    divider: "#CEC9BB",
  },
  shape: { borderRadius: 2 },
  typography: {
    fontFamily,
    h1: { fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 1.05 },
    h2: { fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.1 },
    h3: { fontWeight: 600, letterSpacing: "-0.03em" },
    h4: { fontWeight: 600, letterSpacing: "-0.02em" },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 500, letterSpacing: "-0.01em" },
    subtitle2: { fontWeight: 600, letterSpacing: "0.01em" },
    body1: { fontWeight: 400, lineHeight: 1.55 },
    body2: { fontWeight: 400, lineHeight: 1.5 },
    caption: { fontWeight: 400, letterSpacing: "0.02em" },
    button: { fontWeight: 600, letterSpacing: "0.01em" },
  },
});
