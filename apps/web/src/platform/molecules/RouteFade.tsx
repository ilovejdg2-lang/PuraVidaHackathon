"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Box } from "@mui/material";

const ROUTE_FADE = "220ms cubic-bezier(0.16, 1, 0.3, 1)";

function animationName(pathname: string) {
  const token = Array.from(pathname, (char) => char.charCodeAt(0).toString(16)).join("");
  return `coraRouteIn-${token}`;
}

function RouteFadeMotion() {
  const pathname = usePathname();
  const name = animationName(pathname);

  return (
    <style key={name}>{`
      .cora-route-shell {
        animation: ${name} ${ROUTE_FADE};
      }
      @keyframes ${name} {
        from { opacity: 0.45; }
        to { opacity: 1; }
      }
      @media (prefers-reduced-motion: reduce) {
        .cora-route-shell { animation: none; }
      }
    `}</style>
  );
}

export function RouteFade({ children }: { children: ReactNode }) {
  return (
    <>
      {/* usePathname suspends on [id] during prerender. The shell stays outside that hole. */}
      <Suspense fallback={null}>
        <RouteFadeMotion />
      </Suspense>
      <Box className="cora-route-shell">{children}</Box>
    </>
  );
}
