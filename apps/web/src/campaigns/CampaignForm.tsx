"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type {
  ActorProfile,
  BeneficiaryUnit,
  CampaignDetail,
} from "@humanitarian-platform/shared";

type OrgDirectoryItem = { id: string; name: string; kind: string };

export type CampaignFormValues = {
  organizationId: string;
  name: string;
  emergencyDescription: string;
  fundPurpose: string;
  beneficiaryDescription: string;
  beneficiaryCount: string;
  beneficiaryUnit: "" | BeneficiaryUnit;
  location: string;
  goalAmount: string;
};

const empty: CampaignFormValues = {
  organizationId: "",
  name: "",
  emergencyDescription: "",
  fundPurpose: "",
  beneficiaryDescription: "",
  beneficiaryCount: "",
  beneficiaryUnit: "",
  location: "",
  goalAmount: "",
};

function fromCampaign(campaign: CampaignDetail): CampaignFormValues {
  return {
    organizationId: campaign.organizationId,
    name: campaign.name,
    emergencyDescription: campaign.emergencyDescription,
    fundPurpose: campaign.fundPurpose,
    beneficiaryDescription: campaign.beneficiaryDescription,
    beneficiaryCount:
      campaign.beneficiaryCount != null ? String(campaign.beneficiaryCount) : "",
    beneficiaryUnit: campaign.beneficiaryUnit ?? "",
    location: campaign.location,
    goalAmount: campaign.goalAmount,
  };
}

function validate(values: CampaignFormValues, requireOrg: boolean) {
  const errors: Partial<Record<keyof CampaignFormValues, string>> = {};
  if (requireOrg && !values.organizationId) {
    errors.organizationId = "Elegí la organización responsable.";
  }
  if (!values.name.trim()) errors.name = "El nombre es obligatorio.";
  if (!values.emergencyDescription.trim()) {
    errors.emergencyDescription = "Describí la emergencia.";
  }
  if (!values.fundPurpose.trim()) {
    errors.fundPurpose = "Indicá el destino previsto de los fondos.";
  }
  if (!values.beneficiaryDescription.trim()) {
    errors.beneficiaryDescription = "Describí la población beneficiaria.";
  }
  if (!values.location.trim()) errors.location = "Indicá la ubicación.";
  if (!values.goalAmount.trim()) errors.goalAmount = "Indicá la meta.";
  else if (!/^\d+(\.\d{1,7})?$/.test(values.goalAmount.trim())) {
    errors.goalAmount = "Usá un monto positivo con hasta 7 decimales.";
  } else if (Number(values.goalAmount) <= 0) {
    errors.goalAmount = "La meta debe ser mayor que cero.";
  }
  const hasCount = values.beneficiaryCount.trim() !== "";
  const hasUnit = values.beneficiaryUnit !== "";
  if (hasCount !== hasUnit) {
    errors.beneficiaryUnit =
      "Completá cantidad y unidad juntas, o dejá ambas vacías.";
  }
  if (hasCount && !/^[1-9]\d*$/.test(values.beneficiaryCount.trim())) {
    errors.beneficiaryCount = "La cantidad debe ser un entero positivo.";
  }
  return errors;
}

export function CampaignForm({
  profile,
  initial,
  submitLabel,
  onSubmit,
}: {
  profile: ActorProfile;
  initial?: CampaignDetail;
  submitLabel: string;
  onSubmit: (body: Record<string, unknown>) => Promise<void>;
}) {
  const manageable = useMemo(
    () =>
      profile.memberships.filter((membership) =>
        membership.capabilities.includes("manageCampaign"),
      ),
    [profile],
  );
  const [orgNames, setOrgNames] = useState<Record<string, string>>({});
  const [values, setValues] = useState<CampaignFormValues>(() =>
    initial
      ? fromCampaign(initial)
      : {
          ...empty,
          organizationId: manageable[0]?.organizationId ?? "",
        },
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof CampaignFormValues, string>>
  >({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    const apiBase =
      (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001") +
      "/v1/organizations";
    void fetch(apiBase, { signal: abort.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : []))
      .then((rows: OrgDirectoryItem[]) => {
        const map: Record<string, string> = {};
        for (const row of rows) map[row.id] = row.name;
        setOrgNames(map);
      })
      .catch(() => undefined);
    return () => abort.abort();
  }, []);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty || busy) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty, busy]);

  function setField<K extends keyof CampaignFormValues>(
    key: K,
    value: CampaignFormValues[K],
  ) {
    setDirty(true);
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(values, !initial);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setBusy(true);
    setFormError("");
    try {
      const body: Record<string, unknown> = {
        name: values.name.trim(),
        emergencyDescription: values.emergencyDescription.trim(),
        fundPurpose: values.fundPurpose.trim(),
        beneficiaryDescription: values.beneficiaryDescription.trim(),
        location: values.location.trim(),
        goalAmount: values.goalAmount.trim(),
        beneficiaryCount: values.beneficiaryCount.trim()
          ? Number(values.beneficiaryCount.trim())
          : null,
        beneficiaryUnit: values.beneficiaryUnit || null,
      };
      if (!initial) body.organizationId = values.organizationId;
      await onSubmit(body);
      setDirty(false);
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "No se pudo guardar.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!initial && manageable.length === 0) {
    return (
      <Alert severity="warning">
        Tu cuenta no tiene una organización verificada con permiso para crear
        campañas. Pedí membresía operador en Mi cuenta.
      </Alert>
    );
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={3}>
        {!initial && (
          <FormControl fullWidth error={Boolean(errors.organizationId)}>
            <InputLabel id="campaign-org">Organización responsable</InputLabel>
            <Select
              labelId="campaign-org"
              label="Organización responsable"
              value={values.organizationId}
              onChange={(event) =>
                setField("organizationId", event.target.value)
              }
            >
              {manageable.map((membership) => (
                <MenuItem
                  key={membership.organizationId}
                  value={membership.organizationId}
                >
                  {orgNames[membership.organizationId] ??
                    membership.organizationId}{" "}
                  ({membership.kind})
                </MenuItem>
              ))}
            </Select>
            {errors.organizationId && (
              <Typography variant="caption" color="error">
                {errors.organizationId}
              </Typography>
            )}
          </FormControl>
        )}

        <Box>
          <Typography variant="h6" gutterBottom>
            Identificación
          </Typography>
          <Stack spacing={2}>
            <TextField
              label="Nombre de la campaña"
              value={values.name}
              onChange={(event) => setField("name", event.target.value)}
              error={Boolean(errors.name)}
              helperText={errors.name || "Ejemplo: Respuesta inundaciones 2026"}
              fullWidth
              required
            />
            <TextField
              label="Ubicación o comunidad"
              value={values.location}
              onChange={(event) => setField("location", event.target.value)}
              error={Boolean(errors.location)}
              helperText={errors.location || "Ejemplo: Nicoya, Guanacaste"}
              fullWidth
              required
            />
          </Stack>
        </Box>

        <Box>
          <Typography variant="h6" gutterBottom>
            Emergencia y destino
          </Typography>
          <Stack spacing={2}>
            <TextField
              label="Descripción de la emergencia"
              value={values.emergencyDescription}
              onChange={(event) =>
                setField("emergencyDescription", event.target.value)
              }
              error={Boolean(errors.emergencyDescription)}
              helperText={errors.emergencyDescription}
              fullWidth
              required
              multiline
              minRows={4}
            />
            <TextField
              label="Objetivo y destino previsto de los fondos"
              value={values.fundPurpose}
              onChange={(event) => setField("fundPurpose", event.target.value)}
              error={Boolean(errors.fundPurpose)}
              helperText={
                errors.fundPurpose ||
                "Ejemplo: compra y entrega de kits de higiene"
              }
              fullWidth
              required
              multiline
              minRows={3}
            />
          </Stack>
        </Box>

        <Box>
          <Typography variant="h6" gutterBottom>
            Población beneficiaria
          </Typography>
          <Stack spacing={2}>
            <TextField
              label="Descripción de la población beneficiaria"
              value={values.beneficiaryDescription}
              onChange={(event) =>
                setField("beneficiaryDescription", event.target.value)
              }
              error={Boolean(errors.beneficiaryDescription)}
              helperText={errors.beneficiaryDescription}
              fullWidth
              required
              multiline
              minRows={3}
            />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Cantidad estimada"
                value={values.beneficiaryCount}
                onChange={(event) =>
                  setField("beneficiaryCount", event.target.value)
                }
                error={Boolean(errors.beneficiaryCount)}
                helperText={errors.beneficiaryCount || "Opcional"}
                fullWidth
              />
              <FormControl fullWidth error={Boolean(errors.beneficiaryUnit)}>
                <InputLabel id="beneficiary-unit">Unidad</InputLabel>
                <Select
                  labelId="beneficiary-unit"
                  label="Unidad"
                  value={values.beneficiaryUnit}
                  onChange={(event) =>
                    setField(
                      "beneficiaryUnit",
                      event.target.value as CampaignFormValues["beneficiaryUnit"],
                    )
                  }
                >
                  <MenuItem value="">Sin estimar</MenuItem>
                  <MenuItem value="people">Personas</MenuItem>
                  <MenuItem value="families">Familias</MenuItem>
                </Select>
                {errors.beneficiaryUnit && (
                  <Typography variant="caption" color="error">
                    {errors.beneficiaryUnit}
                  </Typography>
                )}
              </FormControl>
            </Stack>
          </Stack>
        </Box>

        <Box>
          <Typography variant="h6" gutterBottom>
            Meta económica
          </Typography>
          <TextField
            label="Meta en USDC"
            value={values.goalAmount}
            onChange={(event) => setField("goalAmount", event.target.value)}
            error={Boolean(errors.goalAmount)}
            helperText={
              errors.goalAmount ||
              "Solo aportes confirmados cuentan para el progreso. Hasta 7 decimales."
            }
            fullWidth
            required
          />
        </Box>

        {formError && <Alert severity="error">{formError}</Alert>}

        <Button
          type="submit"
          variant="contained"
          disabled={busy}
          sx={{ minHeight: 44, alignSelf: "flex-start" }}
        >
          {busy ? "Guardando…" : submitLabel}
        </Button>
      </Stack>
    </Box>
  );
}
