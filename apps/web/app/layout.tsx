import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@humanitarian-platform/shared";
import { AppProviders } from "../src/providers/AppProviders";

export const metadata: Metadata = {
  title: "Humanitarian Platform",
  description: "Humanitarian platform web application",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
