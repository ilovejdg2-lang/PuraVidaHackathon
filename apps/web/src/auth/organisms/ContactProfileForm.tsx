"use client";

import { useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  LATAM_COUNTRIES,
  isContactComplete,
  type ActorProfile,
} from "@humanitarian-platform/shared";
import { api } from "../../../app/cuenta/api";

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
      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
        <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>
          DATOS DE CONTACTO
        </Typography>
        <Tooltip
          title={
            <Stack spacing={0.75}>
              <strong>¿Por qué te pedimos estos datos?</strong>
              <span>
                Los guardamos en tu perfil para que no tengás que ingresarlos
                cada vez que donés. Si ofrecés suministros, podés indicar un
                contacto al registrar el aporte para coordinar la entrega.
              </span>
              <strong>Usos previstos para estos datos</strong>
              <span>
                <strong>Teléfono.</strong> Para avisarte si algo sale mal con tu
                donativo o coordinar la entrega de suministros. Incluí el código
                de país (ej. +506).
              </span>
              <span>
                <strong>Ciudad o dirección.</strong> Para mostrarte emergencias
                cerca de vos. Con tu ciudad o cantón es suficiente.
              </span>
              <span>
                <strong>País.</strong> Para mostrarte las campañas y emergencias
                de tu país.
              </span>
            </Stack>
          }
          describeChild
          arrow
          enterTouchDelay={0}
          leaveTouchDelay={20000}
        >
          <IconButton
            type="button"
            size="small"
            aria-label="Por qué te pedimos datos de contacto"
          >
            <span aria-hidden="true">ⓘ</span>
          </IconButton>
        </Tooltip>
      </Stack>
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
        sx={{ minHeight: 49, alignSelf: "flex-start" }}
      >
        {busy ? "Guardando…" : submitLabel}
      </Button>
    </Stack>
  );
}
