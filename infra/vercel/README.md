# Vercel — frontend Next.js

- Proyecto preview: `puravida-hackathon` (team `una-6667`).
- **rootDirectory**: `apps/web` (detecta `next`); incluye fuentes fuera del root.
- Install/build desde la raíz del monorepo (`cd ../.. && pnpm …`).
- Production branch: `main` (no promover previews de feature).
- `apps/web/vercel.json` y `infra/vercel/vercel.json` documentan los mismos comandos.

## OAuth redirect (previews)

Google **no admite comodines** en redirect URIs. Usá el alias estable de la
rama (p. ej. `puravida-hackathon-git-feat-integracion-desplie-ec895f-una-6667.vercel.app`)
y registrá exactamente:

`https://<alias-de-rama>.vercel.app/api/auth/callback/google`

Para GitHub OAuth, la misma URL con `/callback/github`. Ver `infra/gcp/README.md`.

## Env (web)

- `NEXT_PUBLIC_API_URL` → dominio de Render.
- `AUTH_SECRET` → compartido con Render.
- `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET`
- `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` (solo servidor; Preview de la feature)
