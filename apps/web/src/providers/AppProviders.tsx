"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { CavosSessionProvider } from "../auth/CavosSessionProvider";
import { PostHogIdentity } from "./PostHogIdentity";
import { brandedTheme } from "../theme/brandedTheme";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={brandedTheme}>
      <CssBaseline />
      <SessionProvider>
        <CavosSessionProvider>{children}</CavosSessionProvider>
        <PostHogIdentity />
      </SessionProvider>
    </ThemeProvider>
  );
}
