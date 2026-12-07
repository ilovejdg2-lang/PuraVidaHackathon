# Fuentes CORA (subconjunto latin)

Fuentes auto-hospedadas del design system, subconjunto `latin` en `.woff2`.

| Archivo | Fuente | Peso | Licencia |
| --- | --- | --- | --- |
| `anton-latin.woff2` | Anton | 400 | SIL Open Font License 1.1 |
| `inter-latin-400.woff2` | Inter | 400 | SIL Open Font License 1.1 |
| `inter-latin-600.woff2` | Inter | 600 | SIL Open Font License 1.1 |

## Por qué están aquí

- `design/tokens.json` es el SSOT de color/forma; las **fuentes** se declaran en
  `apps/web/app/layout.tsx` vía `next/font/google` (Anton + Inter) y se exponen
  como `--font-anton` / `--font-inter`.
- El preview de Storybook **no ejecuta** ese layout, y el iframe de Storybook no
  puede descargar de `fonts.gstatic.com` (se bloquea la red). Por eso estas copias
  locales se sirven desde `design/fonts/` (mismo origen) para que las variables
  `--font-*` resuelvan a archivos reales.
- La app en runtime NO usa estos archivos: sigue usando `next/font` (self-hosted
  en build). Son exclusivos para Storybook/preview.

## Evitar

- No subir binarios a `apps/*/public/` (son assets de runtime del app, no del
  design system). Estos viven en `design/fonts/`.
