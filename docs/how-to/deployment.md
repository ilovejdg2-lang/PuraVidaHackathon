---
rendering: static
title: Despliegue (Vercel + Render + Neon)
description: Frontend en Vercel, API Nest en Render, Postgres en Neon. Auth.js + GitHub/Google.
---

# Despliegue

Topología soportada (no poner Nest como función serverless en Vercel):

| Pieza | Plataforma | Notas |
| --- | --- | --- |
| `apps/web` | **Vercel** | Next.js App Router; root del monorepo o `rootDirectory` documentado |
| `apps/proxy` | **Vercel** | Capa 1 (forward a Nest). Debe compartir origen con `apps/web` — ver [proxy/deploy](./proxy/deploy) |
| `apps/api` | **Render** (web service) | Blueprint `infra/render/render.yaml`; health `GET /v1/health` |
| Postgres | **Neon** | `DATABASE_URL` (+ `DATABASE_SSL_CA` si hace falta) |
| Auth | Auth.js (GitHub y/o Google) en Vercel | `AUTH_SECRET` **idéntico** en Vercel y Render |
| Escrow / USDC | Trustless Work + Stellar Testnet | solo en API / cliente firmado |

## Variables (matriz)

| Nombre | Alcance | Entorno | Propósito |
| --- | --- | --- | --- |
| `AUTH_SECRET` | server | Vercel + Render | Firma JWT Auth.js (compartido) |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | server | Vercel | OAuth GitHub |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | server | Vercel | OAuth Google (ver `infra/gcp/README.md`) |
| `NEXT_PUBLIC_API_URL` | public | Vercel | Base URL de la API (Render) |
| `WEB_ORIGIN` | server | Render | CORS / cookies hacia el frontend |
| `DATABASE_URL` | server | Render (+ local) | Neon Postgres |
| `DATABASE_SSL_CA` | server | Render (+ local) | CA PEM opcional Neon |
| `TRUSTLESS_WORK_API_KEY` | server | Render | Core V2 Testnet |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | server | Render | Solo custody evidence storage (legacy); **no** auth |

Nunca pongas `DATABASE_*`, `AUTH_SECRET` ni API keys en `NEXT_PUBLIC_*`.

## Neon

1. Crear/reusar proyecto Neon (branch `dev` / preview). Para previews temporales sin cuenta Neon firmada se puede usar `neon claim create` (expira ~72h; no es producción).
2. Diferenciar URLs:
   - **Migración / provision**: rol owner (`neondb_owner` o equivalente) → `DATABASE_URL` / `PROVISION_DATABASE_URL`.
   - **Runtime API**: rol de aplicación (`resq_app`) con DML en `resq`/`auth`, sin privilegios de owner. Ver `node apps/api/scripts/provision-preview-app-role.mjs`.
3. En hosts sin CA del sistema (p. ej. claim en Windows), `DATABASE_SSL_INSECURE=1` solo en preview. Preferir `DATABASE_SSL_CA` en entornos reales.
4. Aplicar migraciones (incluye stub `auth.users` y detach opcional del FK a Auth.js):

```bash
pnpm db:migrate
# o: node apps/api/scripts/apply-neon-migrations.mjs
# desde un env file gitignored: node apps/api/scripts/apply-migrations-from-envfile.mjs .env.local
```

Auth.js mapea el id del proveedor (GitHub o Google) a UUID v5 (`authjsProfileId`) antes de insertar en `auth.users` + `resq.profiles`. El mismo correo en ambos proveedores **no** fusiona perfiles. **Impacto:** perfiles creados antes de este mapeo (id numérico crudo como `profiles.id`) quedan huérfanos; no hay re-mapeo automático. Ver `api/identity.md` → "Cambio a sujetos UUID v5 (Auth.js)".

Seed idempotente (preview/Testnet):

```bash
pnpm db:seed
```

## Vercel

- `apps/web/vercel.json` — **SSOT** (install/build monorepo; output `.next`).
  Vercel lo lee porque `rootDirectory` del proyecto es `apps/web`. No duplicar
  en `infra/vercel/` ni en la raíz.
- En el proyecto Vercel: Root Directory = `apps/web`, Framework = Next.js.
- Callbacks OAuth (URIs exactas; Google no admite comodines):  
  `https://<alias-estable>/api/auth/callback/github` y  
  `https://<alias-estable>/api/auth/callback/google`.  
  Preferí el alias de rama Vercel; ver `infra/gcp/README.md`.

## Render

- Blueprint: `infra/render/render.yaml` (`rootDir: .`, build shared+stellar+api).
- Health: `https://<api>/v1/health`.

## Google y billetera Cavos en la misma sesión

- Serví `/api/auth/*` desde el mismo origen de CORA. Next reenvía esas rutas mediante `NEXT_PUBLIC_PROXY_URL` al proxy. En local configurá `AUTH_URL=http://localhost:3000` en el proxy y autorizá `http://localhost:3000/api/auth/callback/google` en el cliente Web de Google. En despliegue usá la URL pública de CORA en ambos lugares.
- Configurá `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET` en el servidor del proxy. Compartí `AUTH_SECRET` entre el proxy y Nest. El ID público de la app de Cavos se configura en la web con `NEXT_PUBLIC_CAVOS_APP_ID`.
- En el entorno Cavos Development de Testnet, registrá **Your own sign-in** con emisor `https://accounts.google.com`, JWKS `https://www.googleapis.com/oauth2/v3/certs` y audiencia igual a `AUTH_GOOGLE_ID`. Habilitá la recuperación social y registrá el mismo Google Client ID en **Bring your own auth**. Incluí el origen de CORA entre los orígenes web permitidos.
- Activá `CAVOS_USE_GOOGLE_IDENTITY=true` en el proxy y reinicialo. El SDK usa el `sub` de Google para identificar la billetera. Conservá el mismo entorno de Cavos y probá con una cuenta de demo en dos navegadores. Antes de habilitarlo para cuentas existentes, compará su dirección Stellar con la anterior. Si la identidad histórica difiere, conservá el flujo anterior para esa cohorte hasta acordar la vinculación.

## Local sin Podman (Windows)

```bash
pnpm bootstrap          # install, build, typecheck, tests; migrate si hay DATABASE_URL
pnpm bootstrap:start    # además levanta web:3000 y api:3001 y espera health
```

Con Podman rootless (Linux/WSL): `make bootstrap`.
