# Neon — Postgres

- Base de datos **Postgres** compatible con `DATABASE_URL`.
- Migraciones: `supabase/migrations/*.sql` (SQL plano). Aplicar con:
  ```bash
  node apps/api/scripts/apply-neon-migrations.mjs
  ```
- Ver `docs/how-to/database/neon-postgres.md`.

## Auth.js + Neon

- Stub `auth.users` / grants: migraciones `202612020001_*`, `202612030002_*`.
- En bases legado Supabase (schema `auth` owned by `supabase_admin`),
  `202612060001_profiles_detach_auth_users.sql` suelta el FK para que Auth.js
  pueda insertar perfiles sin permisos de owner en `auth`.
- En Neon claim/preview limpio el stub es suficiente y `auth` lo posee el owner.

## Roles

| Uso | Rol típico |
| --- | --- |
| Migraciones / seed | owner (`neondb_owner`) |
| Runtime Nest | `resq_app` (DML; sin owner) |

```bash
node apps/api/scripts/provision-preview-app-role.mjs
# escribe .agents/logs/neon-app-url.env (gitignored)
```

## Env

Ver `infra/neon/.env.example` (copiar y completar con valores reales — no commitearlos).
No guardes connection strings con password en Git, PRs ni capturas.
