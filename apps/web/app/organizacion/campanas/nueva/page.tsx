"use client";

import { Alert, Box, Container, Stack, Typography } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "../../../../src/components/SiteHeader";
import { useSessionProfile } from "../../../../src/auth/useSessionProfile";
import { CampaignForm } from "../../../../src/campaigns/CampaignForm";
import { createCampaign } from "../../../../src/campaigns/api";
import { Button } from "@mui/material";

export default function NewCampaignPage() {
  const router = useRouter();
  const { supabase, session, ready, profile, token } = useSessionProfile();

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom>
              Nueva campaña
            </Typography>
            <Typography color="text.secondary">
              La organización se toma de tu membresía activa. No envíes IDs
              ajenos desde el navegador: el servidor los valida.
            </Typography>
          </Box>
          {!supabase && (
            <Alert severity="warning">Falta configurar Supabase.</Alert>
          )}
          {ready && !session && (
            <Alert
              severity="info"
              action={
                <Button component={Link} href="/cuenta" color="inherit">
                  Ir a Mi cuenta
                </Button>
              }
            >
              Iniciá sesión para crear una campaña.
            </Alert>
          )}
          {session && profile && token && (
            <CampaignForm
              profile={profile}
              submitLabel="Crear campaña"
              onSubmit={async (body) => {
                const created = await createCampaign(token, body);
                router.push(`/campanas/${created.id}`);
              }}
            />
          )}
        </Stack>
      </Container>
    </Box>
  );
}
