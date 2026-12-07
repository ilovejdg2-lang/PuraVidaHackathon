---
rendering: static
title: Neon (Postgres) — How-to
description: Usar Neon como base de datos operativa. Auth sigue en Supabase. Conexión vía DATABASE_URL y aplicación de migraciones.
---

# Neon (Postgres) como base de datos

La API lee la conexión de Postgres de `DATABASE_URL` (helper `postgresConnectionOptions` en `packages/shared/src/postgres.ts`, usado por `apps/api/src/identity/database.ts`). Eso significa que la base de datos operativa puede vivir **en cualquier Postgres compatible**, incluido **Neon**, sin tocar SQL ni queries.

**Auth sin cambios:** `SUPABASE_URL` se sigue necesitando para autenticación (Sesión, Cavos). El auth **no** se migra en esta fase.

## 1. Crear el proyecto Neon

1. Crea un proyecto en [neon.tech](https://neon.tech) (no serverless, o pooler si lo tienes).
2. En **Connection Details** copia la **connection string** con `?sslmode=require` (o la pooled URL).
3. Si usas el endpoint pooled/paid, descarga el **CA bundle** (PEM) del panel.

## 2. Configurar el entorno

En `.env` de `apps/api` (y `.env.example` de la raíz):

```bash
DATABASE_URL=postgresql://user:pass@ep-....us-east-1.aws.neon.tech/neondb?sslmode=require
DATABASE_SSL_CA=-----BEGIN CERTIFICATE----- ... -----END CERTIFICATE-----
SUPABASE_URL=https://<project-ref>.supabase.co
```

- `DATABASE_SSL_CA` es opcional; si es multilínea, va entre comillas y `loadApiEnv` la decodifica.
- `SUPABASE_URL` se conserva para auth — no lo elimines.

## 3. Aplicar migraciones

Las migraciones viven en `supabase/migrations/*.sql` (SQL plano Postgres). Se aplican en orden (nombre = cronológico):

```bash
node apps/api/scripts/apply-neon-migrations.mjs
```

El script usa `DATABASE_URL` (o `PROVISION_DATABASE_URL`), corre cada archivo como una query independiente (cada uno lleva su propio `begin; … commit;`) y se detiene ante el primer error.

Alternativa con `psql` directo (el mismo SQL, sin modificar):

```bash
for f in supabase/migrations/*.sql; do
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"
done
```

### Esquema `auth` en Neon

La migración `202612020001_neon_auth_users_stub.sql` crea `auth.users` compatible con el FK de `resq.profiles`. Auth.js (GitHub) no usa Supabase Auth: el id del proveedor se mapea a UUID v5 (`authjsProfileId`) y la API hace upsert en `auth.users` + `resq.profiles`.

Grant de escritura API: `202612030002_auth_users_api_grants.sql`.

## 4. Verificación

```bash
pnpm --filter @humanitarian-platform/api typecheck
```

La verificación en vivo contra un proyecto Neon real queda pendiente de credenciales externas; aquí se documenta el procedimiento.
