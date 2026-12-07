import { Box } from "@mui/material";
import Link from "next/link";

export const navLinkMotionSx = {
  transition: "background-color 180ms ease, color 180ms ease, border-color 180ms ease",
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
  },
} as const;

/**
 * Átomo de navegación: enlace con estado activo. Cuando `active` es true marca
 * `aria-current="page"` y muestra el subrayado de la marca.
 */
export function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Box
      component={Link}
      href={href}
      aria-current={active ? "page" : undefined}
      sx={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        minHeight: 44,
        px: 0.5,
        color: active ? "secondary.main" : "text.primary",
        fontSize: 14,
        fontWeight: 600,
        textDecoration: "none",
        ...navLinkMotionSx,
        "&:hover": { color: "secondary.main" },
        "&:focus-visible": { outline: "2px solid", outlineColor: "text.primary", outlineOffset: 3 },
        "&::after": {
          content: '""',
          position: "absolute",
          left: 4,
          right: 4,
          bottom: 6,
          height: 3,
          bgcolor: active ? "primary.main" : "transparent",
          transition: "background-color 180ms ease",
          "@media (prefers-reduced-motion: reduce)": {
            transition: "none",
          },
        },
      }}
    >
      {label}
    </Box>
  );
}
