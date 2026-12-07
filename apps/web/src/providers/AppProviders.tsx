"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { CavosSessionProvider } from "../auth/CavosSessionProvider";
import { PostHogIdentity } from "./PostHogIdentity";
import { brandedTheme } from "../theme/brandedTheme";
import { BootScreen } from "../platform/organisms/BootScreen";
import { RouteFade } from "../platform/molecules/RouteFade";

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
