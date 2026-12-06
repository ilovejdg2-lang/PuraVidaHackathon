# Vercel — frontend Next.js

- Proyecto preview: `puravida-hackathon` (team `una-6667`).
- **rootDirectory**: `apps/web` (detecta `next`); incluye fuentes fuera del root.
- Install/build desde la raíz del monorepo (`cd ../.. && pnpm …`).
- Production branch: `main` (no promover previews de feature).
- `apps/web/vercel.json` y `infra/vercel/vercel.json` documentan los mismos comandos.

## OAuth redirect (previews)

Los previews tienen URLs dinámicas. Para Google OAuth registrar wildcard:
`https://*-<proyecto>.vercel.app/api/auth/callback/google`.
Para GitHub OAuth, configurar la callback en la app OAuth de GitHub.

## Env (web)

- `NEXT_PUBLIC_API_URL` → dominio de Render.
- `AUTH_SECRET` → compartido con Render.
- `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` (o `AUTH_GOOGLE_*` cuando exista GCP).
