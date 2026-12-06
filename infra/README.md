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

## Herramientas y CLIs

| Tool | Versión | Para qué |
| --- | --- | --- |
| `node` | 24.9.0 | runtime |
| `pnpm` | 11.1.2 | package manager |
| `stellar` | 30.0.1 | contratos / testnet |
| `neonctl` | 9.15.0 | Neon (branching, conexión) |
| `tofu` (OpenTofu) | ≥ 1.6 | provisionamiento Neon (`infra/neon/opentofu/`) |
| `podman` | rootless | dogfood/local containers |
| `gh` | — | PRs GitHub |
| `openspec` | ≥ 1.10 | OpenSpec |
| `curl` / `python3` | — | script de tofu (Neon API) |
| `psql` | — | opcional: inspección SQL |

## Flujo de secretos

- Los valores reales **no** se commitean; solo templates (`*.env.example`).
- `AUTH_SECRET` debe ser idéntico entre Vercel (web) y Render (API).
- `DATABASE_URL`/`DATABASE_SSL_CA` → Render (API) — apunta a Neon.
- `NEXT_PUBLIC_API_URL` → Vercel (web) — apunta a Render.
- Proveedores OAuth (`AUTH_GITHUB_*`, `AUTH_GOOGLE_*`) → Vercel (web).

## Nota Vercel rootDirectory

Vercel espera `vercel.json` en el root directory del proyecto. El proyecto usa
`rootDirectory: apps/web`, por lo que **`apps/web/vercel.json` es el SSOT**
(única fuente de verdad). Las copias en la raíz y en `infra/vercel/` se
eliminaron para evitar drift; no recrearlas.
