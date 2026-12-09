import { findCrCanton } from "@humanitarian-platform/shared";
import type { CampaignFormErrors, CampaignFormValues } from "./types";

const textLimits = {
  name: 150,
  emergencyDescription: 4000,
  fundPurpose: 2000,
  beneficiaryDescription: 2000,
  location: 200,
} as const;

export function validate(
  values: CampaignFormValues,
  requireOrg: boolean,
): CampaignFormErrors {
  const errors: CampaignFormErrors = {};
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
  for (const field of Object.keys(textLimits) as (keyof typeof textLimits)[]) {
    const max = textLimits[field];
    if (values[field].trim().length > max) {
      errors[field] = `Reducí este texto a ${max} caracteres o menos.`;
    }
  }
  if (!values.countryCode) errors.countryCode = "Indicá el país de la emergencia.";
  if (values.countryCode === "CR" && values.subdivisionCode) {
    if (!findCrCanton(values.subdivisionCode)) {
      errors.subdivisionCode = "Elegí un cantón del catálogo.";
    }
  } else if (values.countryCode && values.countryCode !== "CR" && values.subdivisionCode) {
    errors.subdivisionCode = "Solo Costa Rica admite cantón en el MVP.";
  }
  if (values.latitude == null || values.longitude == null) {
    errors.latitude = "Hacé clic en el mapa para marcar dónde ocurrió la emergencia.";
  } else if (
    !Number.isFinite(values.latitude) || Math.abs(values.latitude) > 90 ||
    !Number.isFinite(values.longitude) || Math.abs(values.longitude) > 180
  ) {
    errors.latitude = "El punto seleccionado está fuera del rango del mapa. Elegí otro punto.";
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
