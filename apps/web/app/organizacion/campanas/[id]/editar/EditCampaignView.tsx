"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import type { CampaignDetail } from "@humanitarian-platform/shared";
import { SiteHeader } from "../../../../../src/components/SiteHeader";
import { useSessionProfile } from "../../../../../src/auth/useSessionProfile";
import { CampaignForm } from "../../../../../src/campaigns/CampaignForm";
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
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <SiteHeader />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4" component="h1">
            Editar campaña
          </Typography>
          {ready && !session && (
            <Alert
              severity="info"
              action={
                <Button component={Link} href="/cuenta" color="inherit">
                  Ir a Mi cuenta
                </Button>
              }
            >
              Iniciá sesión para editar.
            </Alert>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          {session && profile && token && campaign && (
            <CampaignForm
              profile={profile}
              initial={campaign}
              submitLabel="Guardar cambios"
              onSubmit={async (body) => {
                const updated = await updateCampaign(token, campaign.id, body);
                router.push(`/campanas/${updated.id}`);
              }}
            />
          )}
        </Stack>
      </Container>
    </Box>
  );
}
