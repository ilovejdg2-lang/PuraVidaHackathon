import type { SxProps, Theme } from "@mui/material/styles";

/**
 * Editorial scroll motion for the landing only.
 * Resting styles stay fully visible. Keyframes run only when the browser
 * supports scroll timelines and the visitor has not asked for reduced motion,
 * so a missing animation never hides type, photography, or the map.
 */
const ease = "cubic-bezier(0.16, 1, 0.3, 1)";

function scrollMotion(declaration: Record<string, unknown>): SxProps<Theme> {
  return {
    "@supports (animation-timeline: view())": {
      "@media (prefers-reduced-motion: no-preference)": declaration,
    },
  };
}

function viewDriven(name: string, range: string, timing: string): Record<string, unknown> {
  return {
    animationName: name,
    animationDuration: "auto",
    animationTimingFunction: timing,
    animationFillMode: "both",
    animationTimeline: "view()",
    animationRange: range,
  };
}

export const landingMotionRootSx: SxProps<Theme> = {
  "@keyframes coraMaskY": {
    from: { transform: "translate3d(0, 110%, 0)" },
    to: { transform: "translate3d(0, 0, 0)" },
  },
  "@keyframes coraMaskSoft": {
    from: { transform: "translate3d(0, 42%, 0)" },
    to: { transform: "translate3d(0, 0, 0)" },
  },
  "@keyframes coraMaskX": {
    from: { transform: "translate3d(-7%, 0, 0)" },
    to: { transform: "translate3d(0, 0, 0)" },
  },
  "@keyframes coraDraw": {
    from: { transform: "scaleX(0)" },
    to: { transform: "scaleX(1)" },
  },
  "@keyframes coraPhoto": {
    from: { transform: "none", clipPath: "inset(0)" },
    to: { transform: "translate3d(0, -2.5%, 0) scale(1.035)", clipPath: "inset(0 0 6% 0)" },
  },
  "@keyframes coraBand": {
    from: { transform: "translate3d(8px, 0, 0)" },
    to: { transform: "translate3d(-8px, 0, 0)" },
  },
  "@keyframes coraPanelLeft": {
    from: { clipPath: "inset(0 100% 0 0)" },
    to: { clipPath: "inset(0)" },
  },
  "@keyframes coraPanelRight": {
    from: { clipPath: "inset(0 0 0 100%)" },
    to: { clipPath: "inset(0)" },
  },
  "@keyframes coraBird": {
    from: { transform: "translate3d(0, 14px, 0)" },
    to: { transform: "translate3d(0, -16px, 0)" },
  },
  "@keyframes coraBirdQuiet": {
    from: { transform: "translate3d(0, 8px, 0)" },
    to: { transform: "translate3d(0, -8px, 0)" },
  },
  "@keyframes coraHeroRise": {
    from: { transform: "translate3d(0, 108%, 0)" },
    to: { transform: "none" },
  },
  "@keyframes coraHeroDrift": {
    from: { backgroundPosition: "center 36%" },
    to: { backgroundPosition: "center 52%" },
  },
};

/** Line box that clips the glyph travel without changing the stacked measure. */
export const typeMaskSx: SxProps<Theme> = {
  display: "block",
  overflow: "hidden",
  py: "0.08em",
  my: "-0.08em",
};

export function maskY(range: string): SxProps<Theme> {
  return scrollMotion(viewDriven("coraMaskY", range, ease));
}

export function maskSoft(range: string): SxProps<Theme> {
  return scrollMotion(viewDriven("coraMaskSoft", range, ease));
}

export function maskX(range: string): SxProps<Theme> {
  return scrollMotion(viewDriven("coraMaskX", range, ease));
}

export function drawLine(range: string): SxProps<Theme> {
  return scrollMotion(viewDriven("coraDraw", range, ease));
}

export const heroPhotoMotionSx: SxProps<Theme> = scrollMotion(
  viewDriven("coraPhoto", "cover 0% cover 100%", "linear"),
);

export const bandShiftSx: SxProps<Theme> = scrollMotion(
  viewDriven("coraBand", "cover 0% cover 100%", "linear"),
);

export function panelClip(side: "left" | "right", range: string): SxProps<Theme> {
  return scrollMotion(viewDriven(side === "left" ? "coraPanelLeft" : "coraPanelRight", range, ease));
}

export const birdDriftSx: SxProps<Theme> = scrollMotion(
  viewDriven("coraBird", "cover 0% cover 100%", "linear"),
);

export const birdQuietSx: SxProps<Theme> = scrollMotion(
  viewDriven("coraBirdQuiet", "cover 0% cover 100%", "linear"),
);
