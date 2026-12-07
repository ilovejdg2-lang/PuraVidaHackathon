import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Anton, Inter, Momo_Signature } from "next/font/google";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import "@humanitarian-platform/shared";
import { AppProviders } from "../src/providers/AppProviders";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-anton",
});

const inter = Inter({
  weight: ["400", "600"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const momo = Momo_Signature({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-momo",
});

export const metadata: Metadata = {
  title: "CORA",
  description:
    "Solidaridad en Costa Rica. Encontrá comunidades que necesitan apoyo y elegí cómo aportar.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${anton.variable} ${inter.variable} ${momo.variable}`}>
      <body className={inter.className}>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <AppProviders>{children}</AppProviders>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
