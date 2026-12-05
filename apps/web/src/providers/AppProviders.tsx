"use client";

import type { ReactNode } from "react";
import { CavosProvider } from "@cavos/kit/react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { grayscaleTheme } from "../theme/grayscaleTheme";

export function AppProviders({ children }: { children: ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_CAVOS_APP_ID;
  const content = appId ? (
    <CavosProvider
      config={{
        appId,
        environment: "development",
        chains: ["stellar"],
        network: "testnet",
        appSalt: process.env.NEXT_PUBLIC_CAVOS_APP_SALT || "puravida-testnet-v1",
        socialRecovery: true,
        deviceApproval: "enclave",
      }}
      modal={{ appName: "Pura Vida", theme: "light" }}
    >
      {children}
    </CavosProvider>
  ) : children;
  return (
    <ThemeProvider theme={grayscaleTheme}>
      <CssBaseline />
      {content}
    </ThemeProvider>
  );
}
