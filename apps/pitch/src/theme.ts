import { createTheme } from "@mui/material/styles";

// Deriva de design/tokens.json (vía @humanitarian-platform/shared o manual).
export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#FF6743" },
    secondary: { main: "#BD4831" },
    background: { default: "#EFEFE7", paper: "#F9F8F3" },
    text: { primary: "#191919", secondary: "#554D42" },
    divider: "#CEC9BB",
  },
  shape: { borderRadius: 2 },
});
