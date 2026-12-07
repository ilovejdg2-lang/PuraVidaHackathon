export const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 0,
    bgcolor: "background.paper",
    "& fieldset": { borderRadius: 0, borderColor: "divider" },
    "&:hover fieldset": { borderColor: "text.primary" },
    "&.Mui-focused fieldset": { borderColor: "primary.main", borderWidth: 1 },
  },
} as const;

export const panelSx = {
  bgcolor: "background.default",
  border: 1,
  borderColor: "divider",
  p: { xs: 2, md: 3 },
  minWidth: 0,
} as const;
