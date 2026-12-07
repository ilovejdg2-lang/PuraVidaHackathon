"use client";

import { Box, Typography } from "@mui/material";
import Link from "next/link";
import { panelClip } from "../landingMotion";
import { textLinkSx } from "../homeLayout";

export type ContributeOptionProps = {
  title: string;
  body: string;
  href: string;
  linkLabel: string;
  surface: "primary" | "default";
  clipSide: "left" | "right";
};

export function ContributeOption({
  title,
  body,
  href,
  linkLabel,
  surface,
  clipSide,
}: ContributeOptionProps) {
  return (
    <Box
      sx={{
        bgcolor: surface === "primary" ? "primary.main" : "background.default",
        color: "text.primary",
        minHeight: 213,
        p: { xs: 3, lg: 4 },
        ...panelClip(clipSide, clipSide === "left" ? "entry 12% cover 46%" : "entry 24% cover 58%"),
      }}
    >
      <Typography component="h3" variant="h3" sx={{ fontSize: 35, lineHeight: 1 }}>
        {title}
      </Typography>
      <Typography sx={{ mt: 2, maxWidth: 486, fontSize: 17, lineHeight: 1.45 }}>
        {body}
      </Typography>
      <Box component={Link} href={href} sx={{ ...textLinkSx, display: "inline-block", mt: 4, fontSize: 14 }}>
        {linkLabel}&nbsp;&nbsp;→
      </Box>
    </Box>
  );
}
