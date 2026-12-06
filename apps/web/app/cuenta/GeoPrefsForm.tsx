"use client";

import { useState } from "react";
import {
  Button,
  Checkbox,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  CR_CANTONS,
  LATAM_COUNTRIES,
  type ActorProfile,
} from "@humanitarian-platform/shared";
import { api } from "./api";

export function GeoPrefsForm({
  token,
  profile,
  onSaved,
}: {
  token: string;
  profile: ActorProfile;
  onSaved: (profile: ActorProfile) => void;
}) {
  const [enabled, setEnabled] = useState(profile.geoPrefs.notifyEnabled);
  const [email, setEmail] = useState(profile.geoPrefs.notifyEmail ?? "");
  const [countries, setCountries] = useState<string[]>(
    profile.geoPrefs.notifyCountries,
  );
  const [subdivisions, setSubdivisions] = useState<string[]>(
    profile.geoPrefs.notifySubdivisions,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function toggle(list: string[], value: string, set: (next: string[]) => void) {
    set(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  return (
    <Stack
      spacing={1}
      component="form"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        void api<ActorProfile>(
          "me/geo-prefs",
          token,
          {
            notifyEnabled: enabled,
            notifyEmail: email.trim() || null,
            notifyCountries: countries,
            notifySubdivisions: subdivisions,
          },
          undefined,
          "PATCH",
        )
          .then(onSaved)
          .catch((cause) => {
            setError(cause instanceof Error ? cause.message : "No se guardó");
          })
          .finally(() => setBusy(false));
      }}
    >
      <Typography variant="h3" component="h2" sx={{ fontSize: 23 }}>
        AVISOS POR ZONA
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Si activás el aviso, al publicar una campaña de ese país o cantón queda
        un correo en la bandeja de prueba. No se envía a un servicio externo.
      </Typography>
      <FormControlLabel
        control={
          <Checkbox
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
        }
        label="Quiero avisos al publicar"
      />
      <TextField
        label="Correo"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required={enabled}
      />
      <Typography variant="body2">Países</Typography>
      <Stack sx={{ maxHeight: 160, overflow: "auto" }}>
        {LATAM_COUNTRIES.map((country) => (
          <FormControlLabel
            key={country.code}
            control={
              <Checkbox
                checked={countries.includes(country.code)}
                onChange={() => toggle(countries, country.code, setCountries)}
              />
            }
            label={country.name}
          />
        ))}
      </Stack>
      <Typography variant="body2">Cantones de Costa Rica</Typography>
      <Stack sx={{ maxHeight: 160, overflow: "auto" }}>
        {CR_CANTONS.map((canton) => (
          <FormControlLabel
            key={canton.code}
            control={
              <Checkbox
                checked={subdivisions.includes(canton.code)}
                onChange={() => toggle(subdivisions, canton.code, setSubdivisions)}
              />
            }
            label={canton.label}
          />
        ))}
      </Stack>
      {error && (
        <Typography color="error" variant="body2">
          {error}
        </Typography>
      )}
      <Button type="submit" variant="outlined" disabled={busy}>
        Guardar avisos
      </Button>
    </Stack>
  );
}
