"use client";

import { Alert, Box, Button, Typography } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense } from "react";
import { CORA_LOADING, CoraLoading } from "../../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../../src/platform/organisms/SiteHeader";
import { useSessionProfile } from "../../../../src/auth/useSessionProfile";
import { RequireSession } from "../../../../src/auth/RequireSession";
import { CampaignForm } from "../../../../src/campaigns/organisms/CampaignForm";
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
        <CoraLoading message={CORA_LOADING.info} />
      )}
    </RequireSession>
  );
}

export default function NewCampaignPage() {
  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Typography sx={{ color: "secondary.main", fontWeight: 600, fontSize: 13, letterSpacing: 0.6 }}>
          ORGANIZACIÓN
        </Typography>
        <Typography variant="h1" sx={{ mt: 1, fontSize: { xs: 40, sm: 52, md: 56 } }}>
          CREAR CAMPAÑA
        </Typography>
        <Typography sx={{ mt: 1, color: "text.secondary" }}>
          Registrá una emergencia. Guardá la ubicación confirmada. Después debés
          publicarla y preparar el escrow antes de recibir donaciones.
        </Typography>
        <Alert severity="info" sx={{ mt: 2 }}>
          Una campaña guardada no está lista para donar hasta tener estado
          activo y escrow preparado.
        </Alert>
        <Box sx={{ mt: 3 }}>
          <Suspense fallback={<CoraLoading message={CORA_LOADING.info} />}>
            <NewCampaignContent />
          </Suspense>
        </Box>
        <Button component={Link} href="/organizacion/campanas" variant="outlined" sx={{ mt: 2, minHeight: 49 }}>
          Cancelar →
        </Button>
      </Box>
    </Box>
  );
}
