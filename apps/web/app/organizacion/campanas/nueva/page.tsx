"use client";

import { Alert, Box, Container, Stack, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { Suspense } from "react";
import { SiteHeader } from "../../../../src/components/SiteHeader";
import { useSessionProfile } from "../../../../src/auth/useSessionProfile";
import { RequireSession } from "../../../../src/auth/RequireSession";
import { CampaignForm } from "../../../../src/campaigns/CampaignForm";
import { createCampaign } from "../../../../src/campaigns/api";

function NewCampaignContent() {
  const router = useRouter();
  const { profile, token } = useSessionProfile();

  return (
    <RequireSession message="Iniciá sesión para crear una emergencia.">
      {profile && token ? (
        <CampaignForm
          profile={profile}
          submitLabel="Crear campaña"
          onSubmit={async (body) => {
            const created = await createCampaign(token, body);
            router.push(`/organizacion/campanas?created=${created.id}`);
          }}
        />
      ) : (
        <Typography role="status">Cargando perfil…</Typography>
      )}
    </RequireSession>
  );
}

export default function NewCampaignPage() {
  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom>
              Nueva emergencia / campaña
            </Typography>
            <Typography color="text.secondary">
              Guardá la emergencia con ubicación confirmada. Después debés
              publicarla y preparar el escrow antes de recibir donaciones.
            </Typography>
          </Box>
          <Alert severity="info">
            Una campaña guardada no está lista para donar hasta tener estado
            activo y escrow preparado.
          </Alert>
          <Suspense fallback={<Typography>Cargando…</Typography>}>
            <NewCampaignContent />
          </Suspense>
        </Stack>
      </Container>
    </Box>
  );
}
