"use client";

import type { ReactNode } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { SessionProvider } from "next-auth/react";
import { CavosSessionProvider } from "../auth/CavosSessionProvider";
import { grayscaleTheme } from "../theme/grayscaleTheme";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={grayscaleTheme}>
      <CssBaseline />
      <SessionProvider>
        <CavosSessionProvider>{children}</CavosSessionProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
