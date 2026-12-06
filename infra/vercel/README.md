# Vercel — frontend Next.js

- `vercel.json` — framework `nextjs`, build con pnpm.
- **Previews**: cada PR/branch genera una URL de preview.
- **rootDirectory**: si Vercel apunta a `infra/vercel`, usar `rootDirectory: infra/vercel`
  (o `apps/web`) en el proyecto; el `vercel.json` debe estar en ese root.

## OAuth redirect (previews)

Los previews tienen URLs dinámicas. Para Google OAuth registrar wildcard:
`https://*-<proyecto>.vercel.app/api/auth/callback/google`.
Para GitHub OAuth, configurar la callback en la app OAuth de GitHub.

## Env (web)

- `NEXT_PUBLIC_API_URL` → dominio de Render.
- `AUTH_SECRET` → compartido con Render.
- `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` (o `AUTH_GOOGLE_*` cuando exista GCP).
