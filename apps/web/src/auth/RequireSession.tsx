"use client";

import { Alert, Button, Stack, Typography } from "@mui/material";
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
  const { supabase, session, ready } = useSessionProfile();
  const pathname = usePathname();
  const search = useSearchParams();
  const query = search.toString();
  const next = safeNext(pathname + (query ? `?${query}` : ""));

  if (!supabase) {
    return <Alert severity="warning">Falta configurar Supabase.</Alert>;
  }
  if (!ready) {
    return <Typography role="status">Restaurando sesión…</Typography>;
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
