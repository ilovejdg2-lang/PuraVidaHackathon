import { Typography } from "@mui/material";
import type { ReactNode } from "react";

export function FormSectionTitle({ children }: { children: ReactNode }) {
  return (
    <Typography
      variant="h3"
      component="h2"
      sx={{ fontSize: { xs: 20, md: 23 } }}
    >
      {children}
    </Typography>
  );
}
