# Despliegue — topología

## Herramientas / CLIs

| Tool | Uso |
| --- | --- |
| `gh` | abrir/mergear PRs |
| `vercel` (opcional) | inspeccionar previews/env |
| `tofu` (OpenTofu) | provisionar Neon (`infra/neon/opentofu/`) |
| `neonctl` | branching, connection-string |
| `stellar` | testnet/contratos |

Este documento describe la topología objetivo tras desacoplar frontend/backend.

## Topología

```text
                          +-----------------------+
                          |        Browser        |
                          +-----------+-----------+
                                      |
                          +-----------v-----------+
                          |   VERCEL (frontend)    |
                          |  Next.js (apps/web)     |
                          |  · SSR / páginas dinámicas|
                          |  · Auth.js v5 (OAuth)   |
                          |  · /api/escrow/* = proxy |
                          +---+--------------------+
                              |  (fetch, Bearer token)
                              v
                          +---+--------------------+
                          |   RENDER (backend)      |
                          |  NestJS (apps/api)      |
                          |  adapters · escrow      |
                          +---+--------------------+
                              |
              +---------------+----------------+
              v                                v
     +--------+-------+          +------------+-----------+
     | NEON (Postgres) |          | Stellar RPC / Horizon   |
     | (base de datos)  |          | Trustless Work (externo) |
     +------------------+          +--------------------------+
```

## Decisión por capa

| Capa | Plataforma | Por qué |
| --- | --- | --- |
| Frontend Next.js | **Vercel** | Host nativo de Next.js; previews por PR/branch. |
| Backend NestJS | **Render** | PaaS genérico; corre `node dist/main` tal cual. |
| Base de datos | **Neon** | Postgres compatible (misma SQL); free tier para demo. |
| Auth | **Auth.js v5** | Vive en la app Next; el API verifica el JWT. |

## Env cross-service

Compartidos entre Vercel (web) y Render (API):

- `AUTH_SECRET` — debe ser **idéntico** en ambos (Auth.js firma/verifica el JWT).
- `WEB_ORIGIN` (en API) — origen permitido por CORS (el dominio de Vercel).

Solo API (Render):

- `DATABASE_URL`, `DATABASE_SSL_CA` → Neon.
- `SUPABASE_URL` — **temporal**: mientras el auth migra desde Supabase.
- `TRUSTLESS_WORK_API_KEY`.

Solo web (Vercel):

- `NEXT_PUBLIC_API_URL` → dominio de Render (`https://<api>.onrender.com`).
- `AUTH_SECRET`, + proveedores OAuth (`AUTH_GOOGLE_ID/SECRET`).

## Vercel previews + OAuth (importante)

Google OAuth **no permite redirect URIs dinámicos**. Cada preview tiene una URL nueva.
Resolver con una de estas opciones:

1. **Wildcard** en Google Cloud Console: `https://*-<proyecto>.vercel.app/api/auth/callback/google` (recomendada).
2. Dominio estable de previews (subdominio fijo) y solo él en el allowlist.
3. En previews, sesión fake (UI only) sin OAuth.

## `infra/` (provisionamiento)

Toda la config de plataformas vive en `infra/` (Clean Architecture):

- `infra/vercel/vercel.json` — frontend Next.js (`framework: nextjs`, build con pnpm).
- `infra/render/render.yaml` — blueprint del servicio API (NestJS); `DATABASE_URL` apunta a Neon.
- `infra/neon/`, `infra/auth/`, `infra/gcp/` — README + `.env.example` por plataforma.

## /dogfood local

El gate de integración es el bootstrap completo:

```bash
make bootstrap   # web + api + contracts + Stellar local
```

## Verificación por capa

- API: `pnpm --filter @humanitarian-platform/api typecheck` y tests.
- Web: `pnpm --filter @humanitarian-platform/web typecheck` y `build`.
- Contracts: `make contracts-test`.
