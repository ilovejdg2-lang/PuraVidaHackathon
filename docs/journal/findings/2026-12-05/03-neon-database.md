---
rendering: static
title: Base de datos Neon (preparación)
description: Hallazgo 2026-12-05 — migraciones y caveat del esquema auth en Neon.
---

# Base de datos Neon (preparación)

- La conexión ya era genérica (`packages/shared/src/postgres.ts` + `DATABASE_URL`).
- Se agregó `apps/api/scripts/apply-neon-migrations.mjs`: aplica
  `supabase/migrations/*.sql` en orden (SQL intacto).
- **Caveat:** `202612030001_identity.sql` referencia `auth.users(id)`. En un Neon
  limpio ese esquema `auth` no existe. Como el auth queda en Supabase (por ahora),
  se debe provisionar el esquema `auth` en el destino o conservar la identidad en la DB
  que lo tenga. Ver `docs/how-to/database/neon-postgres.md`.
- Verificación en vivo pendiente de credenciales de un proyecto Neon real.
