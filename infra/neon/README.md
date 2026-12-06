# Neon — Postgres

- Base de datos **Postgres** compatible con `DATABASE_URL`.
- Migraciones: `supabase/migrations/*.sql` (SQL plano). Aplicar con:
  ```bash
  node apps/api/scripts/apply-neon-migrations.mjs
  ```
- Ver `how-to/database/neon-postgres.md`.

## Caveat

`202612030001_identity.sql` referencia `auth.users(id)`. En Neon limpio ese esquema
`auth` no existe. Mientras el auth esté en Supabase, provisionar el esquema `auth` en
el destino o conservar la identidad donde exista.

## Env

Ver `.env.example` (copiar y completar con valores reales — no commitearlos).
