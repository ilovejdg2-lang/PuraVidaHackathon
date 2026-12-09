export const gutter = { xs: 2, lg: "58px" } as const;

export const textLinkSx = {
  color: "text.primary",
  fontWeight: 600,
  textDecoration: "none",
  transition: "color 180ms ease",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
  "&:hover": { color: "secondary.main" },
} as const;
