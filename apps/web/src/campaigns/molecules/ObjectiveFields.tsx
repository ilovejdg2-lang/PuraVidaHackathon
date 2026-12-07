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
import type { CampaignFormErrors, CampaignFormValues } from "../organisms/CampaignForm/types";
import { FormSectionTitle } from "./FormSectionTitle";
import { panelSx } from "../organisms/CampaignForm/styles";
import type { CampaignFormOnChange } from "./EmergencyInfoFields";

export type ObjectiveFieldsProps = {
  values: CampaignFormValues;
  errors: CampaignFormErrors;
  onChange: CampaignFormOnChange;
};

export function ObjectiveFields({ values, errors, onChange }: ObjectiveFieldsProps) {
  return (
    <Stack spacing={2} sx={panelSx}>
      <FormSectionTitle>OBJETIVO Y POBLACIÓN</FormSectionTitle>
      <Stack spacing={2}>
        <TextField
          label="Objetivo y destino previsto de los fondos"
          value={values.fundPurpose}
          onChange={(event) => onChange("fundPurpose", event.target.value)}
          error={Boolean(errors.fundPurpose)}
          helperText={
            errors.fundPurpose || "Ejemplo: compra y entrega de kits de higiene"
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
        onChange={(event) => onChange("beneficiaryDescription", event.target.value)}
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
          onChange={(event) => onChange("beneficiaryCount", event.target.value)}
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
              onChange(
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
        onChange={(event) => onChange("goalAmount", event.target.value)}
        error={Boolean(errors.goalAmount)}
        helperText={
          errors.goalAmount ||
          "Solo aportes confirmados cuentan para el progreso. Hasta 7 decimales."
        }
        fullWidth
        required
      />
    </Stack>
  );
}
