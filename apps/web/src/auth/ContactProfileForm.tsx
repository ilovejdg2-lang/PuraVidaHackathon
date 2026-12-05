"use client";

import { useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  LATAM_COUNTRIES,
  isContactComplete,
  type ActorProfile,
} from "@humanitarian-platform/shared";
import { api } from "../../app/cuenta/api";

export function ContactProfileForm({
  token,
  profile,
  submitLabel = "Guardar contacto",
  onSaved,
}: {
  token: string;
  profile: ActorProfile;
  submitLabel?: string;
  onSaved: (next: ActorProfile) => void;
}) {
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [addressCity, setAddressCity] = useState(profile.addressCity ?? "");
  const [countryCode, setCountryCode] = useState(profile.countryCode ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const next = await api<ActorProfile>(
        "me/profile",
        token,
        {
          phone: phone.trim(),
          addressCity: addressCity.trim(),
          countryCode,
        },
        undefined,
        "PATCH",
      );
      onSaved(next);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo guardar el contacto.",
      );
    } finally {
      setBusy(false);
    }
  }

  const complete = isContactComplete({
    phone: phone.trim() || null,
    addressCity: addressCity.trim() || null,
    countryCode: countryCode || null,
  });

  return (
    <Stack component="form" spacing={2} onSubmit={handleSubmit} noValidate>
      <Typography variant="h6" component="h2">
        Datos de contacto
      </Typography>
      <Typography color="text.secondary" variant="body2">
        Se reutilizan en donativos posteriores. El acceso sigue siendo con
        Google; el teléfono no es un método de login.
      </Typography>
      <TextField
        label="Teléfono"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        required
        fullWidth
        helperText="Incluí código de país si podés (ej. +506…)"
      />
      <TextField
        label="Ciudad o dirección"
        value={addressCity}
        onChange={(event) => setAddressCity(event.target.value)}
        required
        fullWidth
      />
      <FormControl fullWidth required>
        <InputLabel id="contact-country">País</InputLabel>
        <Select
          labelId="contact-country"
          label="País"
          value={countryCode}
          onChange={(event) => setCountryCode(event.target.value)}
        >
          <MenuItem value="">
            <em>Elegí un país</em>
          </MenuItem>
          {LATAM_COUNTRIES.map((country) => (
            <MenuItem key={country.code} value={country.code}>
              {country.name} ({country.code})
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      {error && <Alert severity="error">{error}</Alert>}
      <Button
        type="submit"
        variant="contained"
        disabled={busy || !complete}
        sx={{ minHeight: 44, alignSelf: "flex-start" }}
      >
        {busy ? "Guardando…" : submitLabel}
      </Button>
    </Stack>
  );
}
