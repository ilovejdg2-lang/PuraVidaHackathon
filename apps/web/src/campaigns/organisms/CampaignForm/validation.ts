import { findCrCanton } from "@humanitarian-platform/shared";
import type { CampaignFormErrors, CampaignFormValues } from "./types";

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
