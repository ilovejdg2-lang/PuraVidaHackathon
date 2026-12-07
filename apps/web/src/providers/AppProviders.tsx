"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { CavosSessionProvider } from "../auth/CavosSessionProvider";
import { PostHogIdentity } from "./PostHogIdentity";
import { brandedTheme } from "../theme/brandedTheme";
import { BootScreen } from "../components/BootScreen";
import { RouteFade } from "../components/RouteFade";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={brandedTheme}>
      <CssBaseline />
      <SessionProvider>
        <CavosSessionProvider>
          <BootScreen />
          <RouteFade>{children}</RouteFade>
        </CavosSessionProvider>
        <PostHogIdentity />
      </SessionProvider>
    </ThemeProvider>
  );
}
