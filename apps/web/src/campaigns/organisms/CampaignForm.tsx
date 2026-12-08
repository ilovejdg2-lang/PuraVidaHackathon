"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Alert, Box, Button } from "@mui/material";
import Link from "next/link";
import type { ActorProfile, CampaignDetail } from "@humanitarian-platform/shared";
import { findCrCanton } from "@humanitarian-platform/shared";
import { apiBase } from "../../lib/api-config";
import {
  empty,
  fromCampaign,
  type CampaignFormErrors,
  type CampaignFormValues,
} from "./CampaignForm/types";
import { validate } from "./CampaignForm/validation";
import { fieldSx } from "./CampaignForm/styles";
import { EmergencyInfoFields } from "../molecules/EmergencyInfoFields";
import { ObjectiveFields } from "../molecules/ObjectiveFields";
import type { CampaignFormOnChange } from "../molecules/EmergencyInfoFields";

export type { CampaignFormValues } from "./CampaignForm/types";

type OrgDirectoryItem = { id: string; name: string; kind: string };

const fieldNames: Partial<Record<keyof CampaignFormValues, string>> = {
  organizationId: "Organización responsable",
  name: "Nombre de la campaña",
  emergencyDescription: "Descripción de la emergencia",
  fundPurpose: "Destino de los fondos",
  beneficiaryDescription: "Población beneficiaria",
  beneficiaryCount: "Cantidad estimada",
  beneficiaryUnit: "Unidad de beneficiarios",
  location: "Ubicación o comunidad",
  countryCode: "País de la emergencia",
  subdivisionCode: "Cantón",
  helperCantonCodes: "Cantones que pueden ayudar",
  latitude: "Punto en el mapa",
  goalAmount: "Meta en USDC",
};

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
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState("");
  const feedbackRef = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    void fetch(`${apiBase()}/organizations`, { signal: abort.signal, cache: "no-store" })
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
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  function showFeedback() {
    requestAnimationFrame(() => {
      feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      feedbackRef.current?.focus({ preventScroll: true });
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || saved) return;
    const nextErrors = validate(values, !initial);
    setErrors(nextErrors);
    setFormError("");
    if (Object.keys(nextErrors).length > 0) {
      showFeedback();
      return;
    }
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
      setSaved(true);
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "No se pudo guardar.",
      );
      showFeedback();
    } finally {
      setBusy(false);
    }
  }

  const validationIssues = Object.entries(errors).filter(([, message]) => Boolean(message));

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
      <Box ref={feedbackRef} tabIndex={-1} sx={{ scrollMarginTop: 24, outline: "none", mb: 2 }}>
        {validationIssues.length > 0 && (
          <Alert severity="warning" role="alert">
            No se guardó la campaña. Revisá estos campos:
            <Box component="ul" sx={{ mb: 0, pl: 3 }}>
              {validationIssues.map(([key, message]) => (
                <li key={key}>{fieldNames[key as keyof CampaignFormValues] ?? key}: {message}</li>
              ))}
            </Box>
          </Alert>
        )}
        {formError && (
          <Alert severity="error" role="alert">
            No se pudo guardar la campaña: {formError}. Tus datos siguen en el formulario.
          </Alert>
        )}
        {busy && <Alert severity="info" role="status">Guardando campaña, esperá un momento…</Alert>}
        {saved && (
          <Alert severity="success" role="status">
            Campaña guardada. Abriendo la siguiente página…{" "}
            <Link href="/organizacion/campanas">Ver mis campañas</Link>
          </Alert>
        )}
      </Box>
      {!initial && (
        <Box sx={{ mb: 2, color: "text.secondary" }}>
          Para guardar la campaña también tenés que hacer clic en el mapa y elegir un punto.
        </Box>
      )}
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

      <Button
        type="submit"
        variant="contained"
        color="primary"
        disabled={busy || saved}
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
