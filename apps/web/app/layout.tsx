import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@humanitarian-platform/shared";

export const metadata: Metadata = {
  title: "Humanitarian Platform",
  description: "Humanitarian platform web application",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
