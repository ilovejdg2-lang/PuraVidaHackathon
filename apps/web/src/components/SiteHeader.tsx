"use client";

import { AppBar, Box, Button, Toolbar, Typography } from "@mui/material";
import Link from "next/link";

const links = [
  { href: "/campanas", label: "Campañas" },
  { href: "/organizacion/campanas", label: "Mis campañas" },
  { href: "/transparencia", label: "Transparencia" },
  { href: "/escrow", label: "Escrow" },
  { href: "/cuenta", label: "Mi cuenta" },
];

export function SiteHeader() {
  return (
    <AppBar position="static" elevation={0} color="default">
      <Toolbar
        sx={{
          gap: 1,
          flexWrap: "wrap",
          py: { xs: 1, sm: 0 },
          alignItems: "center",
        }}
      >
        <Typography
          component={Link}
          href="/"
          variant="h6"
          color="text.primary"
          sx={{ textDecoration: "none", mr: { sm: 2 } }}
        >
          Humanitarian Platform
        </Typography>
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
  );
}
