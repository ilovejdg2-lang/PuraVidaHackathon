import {
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";

/** Estilo visual compartido de los campos del formulario de auth. */
export const authFieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 0,
    bgcolor: "background.paper",
    "& fieldset": { borderRadius: 0, borderColor: "divider" },
    "&:hover fieldset": { borderColor: "text.primary" },
    "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1 },
  },
} as const;

/**
 * Molécula de formulario: campo de contraseña con toggle Ver/Ocultar.
 * Props controlan el estado controlado (value/onChange) y la visibilidad
 * (shown/onToggle) para que el padre sea la única fuente de verdad.
 */
export function PasswordField({
  label,
  value,
  onChange,
  shown,
  onToggle,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  shown: boolean;
  onToggle: () => void;
}) {
  return (
    <TextField
      label={label}
      type={shown ? "text" : "password"}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      fullWidth
      autoComplete="off"
      sx={authFieldSx}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={shown ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
                onClick={onToggle}
                edge="end"
                sx={{ borderRadius: 0 }}
              >
                <Typography component="span" sx={{ fontSize: 13, fontWeight: 600 }}>
                  {shown ? "Ocultar" : "Ver"}
                </Typography>
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
