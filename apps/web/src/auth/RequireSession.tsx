"use client";

import { Alert, Button, Stack } from "@mui/material";
import { CORA_LOADING, CoraLoading } from "../platform/molecules/CoraLoading";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSessionProfile } from "./useSessionProfile";

function safeNext(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return "/";
  return path;
}

export function RequireSession({
  children,
  message = "Iniciá sesión para continuar.",
}: {
  children: React.ReactNode;
  message?: string;
}) {
  const { session, ready } = useSessionProfile();
  const pathname = usePathname();
  const search = useSearchParams();
  const query = search.toString();
  const next = safeNext(pathname + (query ? `?${query}` : ""));

  if (!ready) {
    return <CoraLoading message={CORA_LOADING.info} />;
  }
  if (!session) {
    return (
      <Stack spacing={2}>
        <Alert severity="info">{message}</Alert>
        <Button
          component={Link}
          href={`/cuenta?next=${encodeURIComponent(next)}`}
          variant="contained"
          sx={{ alignSelf: "flex-start", minHeight: 44 }}
        >
          Ir a iniciar sesión
        </Button>
      </Stack>
    );
  }
  return <>{children}</>;
}
