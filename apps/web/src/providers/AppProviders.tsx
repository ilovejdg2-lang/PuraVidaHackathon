"use client";

import type { ReactNode } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { grayscaleTheme } from "../theme/grayscaleTheme";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={grayscaleTheme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
