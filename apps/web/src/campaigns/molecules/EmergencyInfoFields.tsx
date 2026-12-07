"use client";

import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Checkbox from "@mui/material/Checkbox";
import ListItemText from "@mui/material/ListItemText";
import OutlinedInput from "@mui/material/OutlinedInput";
import dynamic from "next/dynamic";
import {
  CR_CANTONS,
  LATAM_COUNTRIES,
  type LatamCountryCode,
  type Membership,
} from "@humanitarian-platform/shared";
import type { CampaignFormErrors, CampaignFormValues } from "../organisms/CampaignForm/types";
import { FormSectionTitle } from "./FormSectionTitle";
import { panelSx } from "../organisms/CampaignForm/styles";

const LocationPicker = dynamic(
  () => import("../../map/organisms/LocationPicker").then((module) => module.LocationPicker),
  { ssr: false },
);

export type CampaignFormOnChange = <K extends keyof CampaignFormValues>(
  key: K,
  value: CampaignFormValues[K],
) => void;

export type EmergencyInfoFieldsProps = {
  values: CampaignFormValues;
  errors: CampaignFormErrors;
  organizationNames: Record<string, string>;
  /** Memberships allowed to manage campaigns; selects the acting organization. */
  manageable: Membership[];
  /** False when editing an existing campaign (organization is fixed). */
  requireOrg: boolean;
  onChange: CampaignFormOnChange;
};

export function EmergencyInfoFields({
  values,
  errors,
  organizationNames,
  manageable,
  requireOrg,
  onChange,
}: EmergencyInfoFieldsProps) {
  return (
    <Stack spacing={2} sx={panelSx}>
      <FormSectionTitle>INFORMACIÓN DE LA EMERGENCIA</FormSectionTitle>
      {requireOrg && (
        <FormControl fullWidth error={Boolean(errors.organizationId)}>
          <InputLabel id="campaign-org">Organización responsable</InputLabel>
          <Select
            labelId="campaign-org"
            label="Organización responsable"
            value={values.organizationId}
            onChange={(event) => onChange("organizationId", event.target.value)}
          >
            {manageable.map((membership) => (
              <MenuItem
                key={membership.organizationId}
                value={membership.organizationId}
              >
                {organizationNames[membership.organizationId] ??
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
          onChange={(event) => onChange("name", event.target.value)}
          error={Boolean(errors.name)}
          helperText={errors.name || "Ejemplo: Respuesta inundaciones 2026"}
          fullWidth
          required
        />
        <TextField
          label="Ubicación o comunidad"
          value={values.location}
          onChange={(event) => onChange("location", event.target.value)}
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
              onChange("countryCode", next);
              onChange("subdivisionCode", next === "CR" ? values.subdivisionCode : "");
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
          <FormControl fullWidth error={Boolean(errors.subdivisionCode)}>
            <InputLabel id="campaign-canton">Cantón (opcional)</InputLabel>
            <Select
              labelId="campaign-canton"
              label="Cantón (opcional)"
              value={values.subdivisionCode}
              onChange={(event) => onChange("subdivisionCode", event.target.value)}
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
          <InputLabel id="helper-countries">Países que pueden ayudar</InputLabel>
          <Select
            labelId="helper-countries"
            multiple
            value={values.helperCountries}
            onChange={(event) => {
              const next = event.target.value as LatamCountryCode[];
              onChange("helperCountries", next);
              onChange(
                "helperCantonCodes",
                next.includes("CR") ? values.helperCantonCodes : [],
              );
            }}
            input={<OutlinedInput label="Países que pueden ayudar" />}
            renderValue={(selected) =>
              selected.length === 0
                ? "Cualquier país LatAm (vacío)"
                : selected
                    .map(
                      (code) =>
                        LATAM_COUNTRIES.find((c) => c.code === code)?.name ?? code,
                    )
                    .join(", ")
            }
          >
            {LATAM_COUNTRIES.map((country) => (
              <MenuItem key={country.code} value={country.code}>
                <Checkbox checked={values.helperCountries.includes(country.code)} />
                <ListItemText primary={country.name} />
              </MenuItem>
            ))}
          </Select>
          <Typography variant="caption" color="text.secondary">
            Vacío = cualquier país del catálogo puede ayudar.
          </Typography>
        </FormControl>
        {values.helperCountries.includes("CR") && (
          <FormControl fullWidth error={Boolean(errors.helperCantonCodes)}>
            <InputLabel id="helper-cantons">
              Cantones CR que pueden ayudar (opcional)
            </InputLabel>
            <Select
              labelId="helper-cantons"
              multiple
              value={values.helperCantonCodes}
              onChange={(event) => onChange("helperCantonCodes", event.target.value as string[])}
              input={<OutlinedInput label="Cantones CR que pueden ayudar (opcional)" />}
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
                  <Checkbox checked={values.helperCantonCodes.includes(canton.code)} />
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
            onChange("latitude", latitude);
            onChange("longitude", longitude);
          }}
        />
        <TextField
          label="Descripción de la emergencia"
          value={values.emergencyDescription}
          onChange={(event) => onChange("emergencyDescription", event.target.value)}
          error={Boolean(errors.emergencyDescription)}
          helperText={errors.emergencyDescription}
          fullWidth
          required
          multiline
          minRows={4}
        />
      </Stack>
    </Stack>
  );
}
