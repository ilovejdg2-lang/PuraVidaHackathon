# infra — provisioning y despliegue

Capa de infraestructura (Clean Architecture): configuración de plataformas,
credenciales OAuth y secretos. El código de aplicación no conoce nada de esto.

## Mapa

| Plataforma | Carpeta | Contenido |
| --- | --- | --- |
| Vercel (frontend Next.js) | `infra/vercel/` | `vercel.json`, previews, OAuth redirect |
| Render (API NestJS) | `infra/render/` | `render.yaml` (blueprint), env template |
| Neon (Postgres) | `infra/neon/` | conexión, SSL CA, migraciones |
| Auth.js | `infra/auth/` | `.env.example` (AUTH_SECRET, proveedores) |
| Google Cloud / OAuth | `infra/gcp/` | proyecto GCP, consent screen, redirects |

## Flujo de secretos

- Los valores reales **no** se commitean; solo templates (`*.env.example`).
- `AUTH_SECRET` debe ser idéntico entre Vercel (web) y Render (API).
- `DATABASE_URL`/`DATABASE_SSL_CA` → Render (API) — apunta a Neon.
- `NEXT_PUBLIC_API_URL` → Vercel (web) — apunta a Render.
- Proveedores OAuth (`AUTH_GITHUB_*`, `AUTH_GOOGLE_*`) → Vercel (web).

## Nota Vercel rootDirectory

Vercel espera `vercel.json` en el root directory del proyecto. Si se mueve a
`infra/vercel/`, configurar `rootDirectory: infra/vercel` (o `apps/web`) en el
dashboard/proyecto.
