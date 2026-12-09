"use client";

import { useEffect, useState } from "react";
import { Box, Button } from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessionProfile } from "../../auth/useSessionProfile";
import { Logo } from "../atoms/Logo";
import { NavLink, navLinkMotionSx } from "../atoms/NavLink";

const links = [
  { href: "/", label: "Inicio" },
  { href: "/mapa", label: "Mapa" },
  { href: "/campanas", label: "Campañas" },
  { href: "/transparencia", label: "Transparencia" },
] as const;

const motionSx = navLinkMotionSx;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const { session, profile } = useSessionProfile();
  const [open, setOpen] = useState(false);
  const canManage =
    profile?.memberships.some((membership) =>
      membership.capabilities.includes("manageCampaign"),
    ) ?? false;

  useEffect(() => {
    // Defer setState to avoid react-hooks/set-state-in-effect cascade renders.
    queueMicrotask(() => setOpen(false));
  }, [pathname]);

  const accountLabel = session ? "Mi cuenta" : "Ingresar  ↗";

  return (
    <Box component="header" sx={{ bgcolor: "background.paper" }}>
      <Box
        sx={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 2,
          minHeight: 72,
          px: { xs: 2, lg: "58px" },
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box
          component={Link}
          href="/"
          aria-label="CORA, inicio"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1.25,
            color: "text.primary",
            textDecoration: "none",
            zIndex: 1,
            ...motionSx,
            "&:hover": { color: "secondary.main" },
            "&:focus-visible": { outline: "2px solid", outlineColor: "text.primary", outlineOffset: 3 },
          }}
        >
          <Logo birdWidth={56} textFontSize={36} />
        </Box>

        <Box
          component="nav"
          aria-label="Principal"
          sx={{
            display: { xs: "none", lg: "flex" },
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
          }}
        >
          {links.map((link) => (
            <NavLink
              key={link.href}
              href={link.href}
              label={link.label}
              active={isActive(pathname, link.href)}
            />
          ))}
        </Box>

        <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1.5, zIndex: 1 }}>
          {canManage ? (
            <Box sx={{ display: { xs: "none", lg: "block" } }}>
              <NavLink
                href="/organizacion/campanas"
                label="Mis campañas"
                active={isActive(pathname, "/organizacion/campanas")}
              />
            </Box>
          ) : null}
          <Button
            component={Link}
            href="/cuenta"
            variant="contained"
            sx={{
              minHeight: { xs: 44, sm: 49 },
              px: { xs: 1.25, sm: 2 },
              bgcolor: "text.primary",
              color: "background.paper",
              "&:hover": {
                bgcolor: "secondary.main",
                color: "secondary.contrastText",
              },
            }}
          >
            {accountLabel}
          </Button>
          <Button
            type="button"
            variant="outlined"
            aria-expanded={open}
            aria-controls="navegacion-movil"
            onClick={() => setOpen((value) => !value)}
            sx={{ display: { xs: "inline-flex", lg: "none" }, minHeight: 44, px: 1.5 }}
          >
            {open ? "Cerrar" : "Menú"}
          </Button>
        </Box>
      </Box>

      <Box
        id="navegacion-movil"
        component="nav"
        aria-label="Principal móvil"
        sx={{
          display: { xs: open ? "flex" : "none", lg: "none" },
          flexDirection: "column",
          gap: 0.5,
          px: 2,
          py: 1.5,
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        {links.map((link) => (
          <NavLink
            key={link.href}
            href={link.href}
            label={link.label}
            active={isActive(pathname, link.href)}
          />
        ))}
        {canManage ? (
          <NavLink
            href="/organizacion/campanas"
            label="Mis campañas"
            active={isActive(pathname, "/organizacion/campanas")}
          />
        ) : null}
      </Box>
    </Box>
  );
}
