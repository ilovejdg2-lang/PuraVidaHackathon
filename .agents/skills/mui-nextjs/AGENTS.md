# Material UI + Next.js — convenciones (adaptadas del skill oficial MUI v9)

> Fuente: https://mui.com/material-ui/integrations/nextjs/ · https://github.com/mui/material-ui/tree/master/skills/material-ui-nextjs

## App Router (recomendado)
- Añadir `@mui/material-nextjs` + `@emotion/cache`.
- En `app/layout.tsx`, envolver bajo `<body>` con `AppRouterCacheProvider` desde la entrada que coincida con tu major de Next: `@mui/material-nextjs/v<NN>-appRouter` (p.ej. `v16-appRouter`). Recoge CSS de MUI en SSR/streaming.
- `options={{ enableCssLayer: true }}` si combinas con Tailwind/CSS Modules/CSS global (`@layer mui`).
- `useSearchParams()` (URL-driven UI) dentro de `<Suspense>` (server page). No uses `fallback={null}` para UI que ocupa layout: usá `Skeleton` con mismas dimensiones.

## Fuentes (`next/font`)
- **Roboto (default):** aplicá `className={roboto.className}` en `<html>`; **no** pongas `typography.fontFamily` en el theme (rompe letter-spacing).
- **Custom fonts:** `next/font/google` con `variable: '--font-…'`, `className={font.variable}` en `<html>`, y `typography.fontFamily: 'var(--font-…)'` en un theme `'use client'`. Envuelto con `ThemeProvider` dentro de `AppRouterCacheProvider`.

## CSS theme variables y SSR
- `cssVariables: true` en `createTheme`; `suppressHydrationWarning` en `<html>` al usar `colorSchemes` (evita mismatch de hidratación).

## Link y `component` prop (Next 16)
- No pases `next/link` directo a `component` ("Functions cannot be passed directly to Client Components").
- Creá un wrapper client `'use client'` que re-exporte `Link` de `next/link` y usá `component={Link}`.

## Cheat
- `AppRouterCacheProvider` (App) · `AppCacheProvider`/`DocumentHeadTags` (Pages).
- El import debe matchear el major de Next (`v16-appRouter` para Next 16).
