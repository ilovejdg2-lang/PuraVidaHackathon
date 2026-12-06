"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { CavosSessionProvider } from "../auth/CavosSessionProvider";
import { PostHogIdentity } from "./PostHogIdentity";
import { grayscaleTheme } from "../theme/grayscaleTheme";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={grayscaleTheme}>
      <CssBaseline />
      <SessionProvider>
        <CavosSessionProvider>{children}</CavosSessionProvider>
        <PostHogIdentity />
      </SessionProvider>
    </ThemeProvider>
  );
}
