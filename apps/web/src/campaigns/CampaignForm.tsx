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
  LatamCountryCode,
} from "@humanitarian-platform/shared";
import {
  CR_CANTONS,
  LATAM_COUNTRIES,
  findCrCanton,
} from "@humanitarian-platform/shared";
import Checkbox from "@mui/material/Checkbox";
import ListItemText from "@mui/material/ListItemText";
import OutlinedInput from "@mui/material/OutlinedInput";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(
  () =>
    import("../map/LocationPicker").then((module) => module.LocationPicker),
  { ssr: false },
);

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
  countryCode: "" | LatamCountryCode;
  subdivisionCode: string;
  helperCountries: LatamCountryCode[];
  helperCantonCodes: string[];
  latitude: number | null;
  longitude: number | null;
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
  countryCode: "",
  subdivisionCode: "",
  helperCountries: [],
  helperCantonCodes: [],
  latitude: null,
  longitude: null,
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
    countryCode: campaign.countryCode ?? "",
    subdivisionCode: campaign.subdivisionCode ?? "",
    helperCountries: [...campaign.helperCountries],
    helperCantonCodes: campaign.helperSubdivisions
      .filter((row) => row.countryCode === "CR")
      .map((row) => row.code),
    latitude: campaign.latitude,
    longitude: campaign.longitude,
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
  if (!values.countryCode) errors.countryCode = "Indicá el país de la emergencia.";
  if (values.countryCode === "CR" && values.subdivisionCode) {
    if (!findCrCanton(values.subdivisionCode)) {
      errors.subdivisionCode = "Elegí un cantón del catálogo.";
    }
  } else if (values.countryCode && values.countryCode !== "CR" && values.subdivisionCode) {
    errors.subdivisionCode = "Solo Costa Rica admite cantón en el MVP.";
  }
  if (values.latitude == null || values.longitude == null) {
    errors.latitude = "Confirmá el punto en el mapa.";
  }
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
  if (
    values.helperCantonCodes.length > 0 &&
    !values.helperCountries.includes("CR")
  ) {
    errors.helperCantonCodes =
      "Para restringir cantones, incluí Costa Rica en países que pueden ayudar.";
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

  const fieldSx = {
    "& .MuiOutlinedInput-root": {
      borderRadius: 0,
      bgcolor: "background.paper",
      "& fieldset": { borderRadius: 0, borderColor: "divider" },
      "&:hover fieldset": { borderColor: "text.primary" },
      "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1 },
    },
  } as const;
  const panelSx = {
    bgcolor: "background.default",
    border: 1,
    borderColor: "divider",
    p: { xs: 2, md: 3 },
    minWidth: 0,
  } as const;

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
      <Stack spacing={2} sx={panelSx}>
        <Typography variant="h3" component="h2" sx={{ fontSize: { xs: 20, md: 23 } }}>
          INFORMACIÓN DE LA EMERGENCIA
        </Typography>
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
            <FormControl fullWidth required error={Boolean(errors.countryCode)}>
              <InputLabel id="campaign-country">País de la emergencia</InputLabel>
              <Select
                labelId="campaign-country"
                label="País de la emergencia"
                value={values.countryCode}
                onChange={(event) => {
                  const next = event.target.value as CampaignFormValues["countryCode"];
                  setDirty(true);
                  setValues((current) => ({
                    ...current,
                    countryCode: next,
                    subdivisionCode: next === "CR" ? current.subdivisionCode : "",
                  }));
                }}
              >
                <MenuItem value="">
                  <em>Elegí un país</em>
                </MenuItem>
                {LATAM_COUNTRIES.map((country) => (
                  <MenuItem key={country.code} value={country.code}>
                    {country.name}
                  </MenuItem>
                ))}
              </Select>
              {errors.countryCode && (
                <Typography variant="caption" color="error">
                  {errors.countryCode}
                </Typography>
              )}
            </FormControl>
            {values.countryCode === "CR" && (
              <FormControl
                fullWidth
                error={Boolean(errors.subdivisionCode)}
              >
                <InputLabel id="campaign-canton">Cantón (opcional)</InputLabel>
                <Select
                  labelId="campaign-canton"
                  label="Cantón (opcional)"
                  value={values.subdivisionCode}
                  onChange={(event) =>
                    setField("subdivisionCode", event.target.value)
                  }
                >
                  <MenuItem value="">Sin cantón</MenuItem>
                  {CR_CANTONS.map((canton) => (
                    <MenuItem key={canton.code} value={canton.code}>
                      {canton.label}
                    </MenuItem>
                  ))}
                </Select>
                {errors.subdivisionCode && (
                  <Typography variant="caption" color="error">
                    {errors.subdivisionCode}
                  </Typography>
                )}
              </FormControl>
            )}
            <FormControl fullWidth>
              <InputLabel id="helper-countries">
                Países que pueden ayudar
              </InputLabel>
              <Select
                labelId="helper-countries"
                multiple
                value={values.helperCountries}
                onChange={(event) => {
                  const next = event.target.value as LatamCountryCode[];
                  setDirty(true);
                  setValues((current) => ({
                    ...current,
                    helperCountries: next,
                    helperCantonCodes: next.includes("CR")
                      ? current.helperCantonCodes
                      : [],
                  }));
                }}
                input={<OutlinedInput label="Países que pueden ayudar" />}
                renderValue={(selected) =>
                  selected.length === 0
                    ? "Cualquier país LatAm (vacío)"
                    : selected
                        .map(
                          (code) =>
                            LATAM_COUNTRIES.find((c) => c.code === code)?.name ??
                            code,
                        )
                        .join(", ")
                }
              >
                {LATAM_COUNTRIES.map((country) => (
                  <MenuItem key={country.code} value={country.code}>
                    <Checkbox
                      checked={values.helperCountries.includes(country.code)}
                    />
                    <ListItemText primary={country.name} />
                  </MenuItem>
                ))}
              </Select>
              <Typography variant="caption" color="text.secondary">
                Vacío = cualquier país del catálogo puede ayudar.
              </Typography>
            </FormControl>
            {values.helperCountries.includes("CR") && (
              <FormControl
                fullWidth
                error={Boolean(errors.helperCantonCodes)}
              >
                <InputLabel id="helper-cantons">
                  Cantones CR que pueden ayudar (opcional)
                </InputLabel>
                <Select
                  labelId="helper-cantons"
                  multiple
                  value={values.helperCantonCodes}
                  onChange={(event) =>
                    setField(
                      "helperCantonCodes",
                      event.target.value as string[],
                    )
                  }
                  input={
                    <OutlinedInput label="Cantones CR que pueden ayudar (opcional)" />
                  }
                  renderValue={(selected) =>
                    selected
                      .map(
                        (code) =>
                          CR_CANTONS.find((c) => c.code === code)?.label ?? code,
                      )
                      .join(", ")
                  }
                >
                  {CR_CANTONS.map((canton) => (
                    <MenuItem key={canton.code} value={canton.code}>
                      <Checkbox
                        checked={values.helperCantonCodes.includes(canton.code)}
                      />
                      <ListItemText primary={canton.label} />
                    </MenuItem>
                  ))}
                </Select>
                {errors.helperCantonCodes && (
                  <Typography variant="caption" color="error">
                    {errors.helperCantonCodes}
                  </Typography>
                )}
              </FormControl>
            )}
            <LocationPicker
              latitude={values.latitude}
              longitude={values.longitude}
              error={errors.latitude}
              onChange={({ latitude, longitude }) => {
                setDirty(true);
                setValues((current) => ({
                  ...current,
                  latitude,
                  longitude,
                }));
              }}
            />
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
          </Stack>
      </Stack>
      <Stack spacing={2} sx={panelSx}>
        <Typography variant="h3" component="h2" sx={{ fontSize: { xs: 20, md: 23 } }}>
          OBJETIVO Y POBLACIÓN
        </Typography>
        <Stack spacing={2}>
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
      </Stack>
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
