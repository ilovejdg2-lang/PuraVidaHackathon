---
title: Vercel — deploy y previews
description: Frontend Next.js en Vercel (apps/web): config SSOT y habilitación de previews por PR.
---

# Vercel — deploy y previews

## Config (SSOT)

- `apps/web/vercel.json` — **único archivo que Vercel lee** porque
  `rootDirectory` del proyecto es `apps/web`. Install/build desde la raíz del
  monorepo; output `.next`. No duplicar en `infra/vercel/` ni en la raíz.
- En el proyecto Vercel: **Root Directory = `apps/web`**, Framework = Next.js.

## Previews (Vercel)

Los previews por PR requieren tres cosas. Ninguna es un archivo del repo: la
config del proyecto se hace en el **dashboard de Vercel** (la ausencia de esto
provocó el check `Vercel` en rojo).

1. **Habilitar previews** — proyecto Vercel → *Settings → Git → Preview
   Deployments* → habilitar para *all branches / pull requests*. Sin esto, el
   deploy de preview no se genera (o falla).
2. **Env del entorno Preview** — copiar las mismas variables que Production
   (`AUTH_SECRET` idéntico, `AUTH_GITHUB_/GOOGLE_ID/SECRET`,
   `NEXT_PUBLIC_API_URL`). Si la API usa una base Neon `claim` temporal,
   ajustar `DATABASE_URL` en la API (Render). Ver `.env.preview.example`.
3. **Callbacks OAuth de preview** — registrar el alias estable de rama
   (`https://<alias>.vercel.app/api/auth/callback/{github,google}`) en Google
   y GitHub. Google no admite comodines; ver `infra/gcp/README.md`.

Verificación post-merge a `dev`: abrir el preview link y probar login OAuth.
