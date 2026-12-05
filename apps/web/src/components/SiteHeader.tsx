"use client";

import { AppBar, Box, Button, Toolbar } from "@mui/material";
import Link from "next/link";
import { TestnetBanner } from "./TestnetBanner";

const links = [
  { href: "/", label: "Inicio" },
  { href: "/mapa", label: "Mapa" },
  { href: "/campanas", label: "Campañas" },
  { href: "/organizacion/campanas", label: "Mis campañas" },
  { href: "/transparencia", label: "Transparencia" },
  { href: "/cuenta", label: "Mi cuenta" },
] as const;

/**
 * Static chrome only — no Date/locale/window branches so SSR HTML matches the client.
 * Brand uses a plain Next Link (not MUI Typography-as-Link) to avoid polymorphic nesting quirks.
 */
export function SiteHeader() {
  return (
    <Box component="header">
      <TestnetBanner />
      <AppBar position="static" elevation={0} color="default">
        <Toolbar
          sx={{
            gap: 1,
            flexWrap: "wrap",
            py: { xs: 1, sm: 0 },
            alignItems: "center",
          }}
        >
          <Box
            component={Link}
            href="/"
            sx={{
              mr: { sm: 2 },
              typography: "h6",
              color: "text.primary",
              textDecoration: "none",
              display: "inline-block",
              fontWeight: 600,
            }}
          >
            Humanitarian Platform
          </Box>
          <Box
            component="nav"
            aria-label="Principal"
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 0.5,
              ml: { sm: "auto" },
            }}
          >
            {links.map((link) => (
              <Button
                key={link.href}
                component={Link}
                href={link.href}
                color="inherit"
                size="small"
                sx={{ minHeight: 44 }}
              >
                {link.label}
              </Button>
            ))}
          </Box>
        </Toolbar>
      </AppBar>
    </Box>
  );
}
