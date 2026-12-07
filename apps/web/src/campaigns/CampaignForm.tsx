"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Alert, Box, Button } from "@mui/material";
import type { ActorProfile, CampaignDetail } from "@humanitarian-platform/shared";
import { findCrCanton } from "@humanitarian-platform/shared";
import {
  empty,
  fromCampaign,
  type CampaignFormErrors,
  type CampaignFormValues,
} from "./CampaignForm/types";
import { validate } from "./CampaignForm/validation";
import { fieldSx } from "./CampaignForm/styles";
import { EmergencyInfoFields } from "./CampaignForm/EmergencyInfoFields";
import { ObjectiveFields } from "./CampaignForm/ObjectiveFields";
import type { CampaignFormOnChange } from "./CampaignForm/EmergencyInfoFields";

export type { CampaignFormValues } from "./CampaignForm/types";

type OrgDirectoryItem = { id: string; name: string; kind: string };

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
  const [errors, setErrors] = useState<CampaignFormErrors>({});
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

  const handleChange: CampaignFormOnChange = (key, value) => {
    setDirty(true);
    setValues((current) => ({ ...current, [key]: value }));
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors = validate(values, !initial);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setBusy(true);
    setFormError("");
    try {
      const canton =
        values.countryCode === "CR" && values.subdivisionCode
          ? findCrCanton(values.subdivisionCode)
          : null;
      const helperSubdivisions = values.helperCountries.includes("CR")
        ? values.helperCantonCodes
            .map((code) => findCrCanton(code))
            .filter((row): row is NonNullable<typeof row> => row != null)
            .map((row) => ({
              countryCode: "CR" as const,
              code: row.code,
              label: row.label,
            }))
        : [];
      const body: Record<string, unknown> = {
        name: values.name.trim(),
        emergencyDescription: values.emergencyDescription.trim(),
        fundPurpose: values.fundPurpose.trim(),
        beneficiaryDescription: values.beneficiaryDescription.trim(),
        location: values.location.trim(),
        countryCode: values.countryCode,
        subdivisionCode: canton?.code ?? null,
        subdivisionLabel: canton?.label ?? null,
        helperCountries: values.helperCountries,
        helperSubdivisions,
        latitude: values.latitude,
        longitude: values.longitude,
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
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      sx={{ "& .MuiFormControl-root": fieldSx, "& .MuiTextField-root": fieldSx }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) minmax(0, 1fr)" },
          gap: 2,
          alignItems: "start",
        }}
      >
        <EmergencyInfoFields
          values={values}
          errors={errors}
          organizationNames={orgNames}
          manageable={manageable}
          requireOrg={!initial}
          onChange={handleChange}
        />
        <ObjectiveFields values={values} errors={errors} onChange={handleChange} />
      </Box>

      {formError && <Alert severity="error" sx={{ mt: 2 }}>{formError}</Alert>}

      <Button
        type="submit"
        variant="contained"
        color="primary"
        disabled={busy}
        sx={{
          mt: 3,
          minHeight: 49,
          alignSelf: "flex-start",
          transition: "background-color 240ms ease, color 240ms ease",
          "@media (prefers-reduced-motion: reduce)": { transition: "none" },
        }}
      >
        {busy ? "Guardando…" : `${submitLabel}  →`}
      </Button>
    </Box>
  );
}
