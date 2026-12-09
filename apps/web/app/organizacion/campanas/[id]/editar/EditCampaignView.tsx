"use client";

import { useEffect, useState } from "react";
import { Alert, Box, Button, Typography } from "@mui/material";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import type { CampaignDetail } from "@humanitarian-platform/shared";
import { CORA_LOADING, CoraLoading } from "../../../../../src/platform/molecules/CoraLoading";
import { SiteHeader } from "../../../../../src/platform/organisms/SiteHeader";
import { useSessionProfile } from "../../../../../src/auth/useSessionProfile";
import { CampaignForm } from "../../../../../src/campaigns/organisms/CampaignForm";
import {
  CampaignApiError,
  getMyCampaign,
  updateCampaign,
} from "../../../../../src/campaigns/api";

type LoadState =
  | { status: "idle" }
  | { status: "ok"; id: string; campaign: CampaignDetail }
  | { status: "error"; id: string; message: string };

export default function EditCampaignView() {
  const params = useParams<{ id: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const { session, ready, profile, token } = useSessionProfile();
  const [state, setState] = useState<LoadState>({ status: "idle" });

  useEffect(() => {
    if (!token || !params.id) return;
    const abort = new AbortController();
    const id = params.id;
    void getMyCampaign(token, id, abort.signal)
      .then((campaign) => {
        if (!abort.signal.aborted) {
          setState({ status: "ok", id, campaign });
        }
      })
      .catch((cause) => {
        if (abort.signal.aborted) return;
        setState({
          status: "error",
          id,
          message:
            cause instanceof CampaignApiError
              ? cause.message
              : "No se pudo cargar la campaña.",
        });
      });
    return () => abort.abort();
  }, [token, params.id]);

  const campaign =
    state.status === "ok" && state.id === params.id ? state.campaign : null;
  const error =
    state.status === "error" && state.id === params.id ? state.message : "";

  return (
    <Box component="main" sx={{ minHeight: "100vh", bgcolor: "background.paper", overflowX: "hidden" }}>
      <SiteHeader />
      <Box sx={{ px: { xs: 2, lg: "58px" }, py: { xs: 3, lg: 5 }, maxWidth: 1280, mx: "auto" }}>
        <Typography sx={{ color: "secondary.main", fontWeight: 600, fontSize: 13, letterSpacing: 0.6 }}>
          ORGANIZACIÓN
        </Typography>
        <Typography variant="h1" sx={{ mt: 1, fontSize: { xs: 40, sm: 52, md: 56 } }}>
          EDITAR CAMPAÑA
        </Typography>
        <Typography sx={{ mt: 1, color: "text.secondary" }}>
          {campaign ? campaign.name : "Actualizá los datos de una campaña existente."}
        </Typography>
        {ready && !session && (
          <Alert
            severity="info"
            sx={{ mt: 2 }}
            action={
              <Button component={Link} href={"/cuenta?next=" + encodeURIComponent(pathname)} color="inherit">
                Ir a Mi cuenta
              </Button>
            }
          >
            Iniciá sesión para editar.
          </Alert>
        )}
        {session && token && !campaign && !error && (
          <CoraLoading message={CORA_LOADING.info} sx={{ mt: 2 }} />
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        {session && profile && token && campaign && (
          <Box sx={{ mt: 3 }}>
            <CampaignForm
              profile={profile}
              initial={campaign}
              submitLabel="Guardar cambios"
              onSubmit={async (body) => {
                const updated = await updateCampaign(token, campaign.id, body);
                router.push(`/campanas/${updated.id}`);
              }}
            />
            <Button component={Link} href="/organizacion/campanas" variant="outlined" sx={{ mt: 2, minHeight: 49 }}>
              Cancelar →
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  );
}
