# Evidencia — Neon DB (A) — implementer

**Worktree:** `.agents/worktrees/neon-db` — rama `neon-db`
**Baseline:** `4e99319` (refactor escrow→API) — no revertido
**Fecha:** 2026-12-05

## Alcance cumplido

Preparar el backend para usar **Neon (Postgres)** como base de datos, sin cambiar SQL ni semántica. Auth permanece en Supabase.

## Archivos cambiados

| Archivo | Cambio |
| --- | --- |
| `.env.example` | `DATABASE_URL` documentada para apuntar a Neon; comentario sobre `DATABASE_SSL_CA`; se aclara que `SUPABASE_URL` se conserva para auth |
| `README.md` | Nueva sección «Base de datos (Neon / Postgres)» con enlace al how-to y a la aplicación de migraciones |
| `docs.json` | Grupo «Base de datos / Neon» en el tab How-to, apuntando a `docs/how-to/database/neon-postgres` |
| `apps/api/scripts/apply-neon-migrations.mjs` | **Nuevo** script que aplica todos los `supabase/migrations/*.sql` en orden |
| `docs/how-to/database/neon-postgres.md` | **Nuevo** how-to: conexión Neon, `DATABASE_URL`/`DATABASE_SSL_CA`, aplicación de migraciones, caveat `auth` y verificación |

**No tocado:** `supabase/migrations/*.sql` (SQL sin modificar), `apps/web`, migración del auth, queries/esquema.

## Conexión

Ya era genérica: `packages/shared/src/postgres.ts` (`postgresConnectionOptions`) + `apps/api/src/identity/database.ts` leen `DATABASE_URL` y `DATABASE_SSL_CA` vía `process.env`. No hay dependencia del host de Supabase para la DB (el único uso de `SUPABASE_URL` es auth en `identity/session.ts` y `custody/service.ts`). No hizo falta tocar estos archivos (se leyeron y verificaron).

## Migraciones para Neon

```bash
node apps/api/scripts/apply-neon-migrations.mjs
```

- Lee todos los `supabase/migrations/*.sql` ordenados por nombre (cronológico).
- Corre cada archivo como una query independiente; cada migración lleva su propio `begin; … commit;`, por lo que el error se reporta por archivo y la ejecución se detiene ante el primero (equivalente a `psql -v ON_ERROR_STOP=1`).
- Usa `DATABASE_URL` (fallback `PROVISION_DATABASE_URL`) y `DATABASE_SSL_CA` (PEM multilínea vía `loadApiEnv`).
- No modifica el SQL en ningún caso.

Alternativa con `psql` directo documentada en el how-to.

## Verificación

**Typecheck API (verde):**

```bash
pnpm --filter @humanitarian-platform/api typecheck
```

Resultado: `exit=0` — `tsc -p tsconfig.json --noEmit` sin errores (se construyeron antes `@humanitarian-platform/shared` y `@humanitarian-platform/stellar` para generar `dist`; baseline también verde).

**Sintaxis / carga del script:**

- `node --check apps/api/scripts/apply-neon-migrations.mjs` → OK.
- `docs.json` → JSON válido.
- Sin credenciales, el script falla limpiamente: `Error: Missing DATABASE_URL (set DATABASE_URL or PROVISION_DATABASE_URL)` (confirma que resuelve el helper compartido).

## Incertidumbre restante

1. **Verificación en vivo pendiente:** no hay credenciales de un proyecto Neon real. No se pudo ejecutar `apply-neon-migrations.mjs` contra Neon ni probar conexión. El procedimiento queda documentado para el controller / integrator.
2. **Caveat `auth.users`:** `202612030001_identity.sql` crea `resq.profiles` con `references auth.users(id)`. En un Neon limpio ese esquema `auth` no existe. Como el auth queda en Supabase (fuera de alcance), o se provisiona el esquema `auth` en el destino, o se conserva la tabla de identidad en una DB que lo tenga. Documentado en el how-to. El resto de las 12 migraciones son independientes de `auth`.
3. **Selección de endpoint Neon:** pooler/paid requieren `DATABASE_SSL_CA`; la pooled URL con `sslmode=require` es la recomendada. No verificado contra un proyecto real.

## Condiciones de parada

Ninguna se activó: no hubo ediciones fuera de alcance, no falló ningún comando de forma repetida, y la única falta es de credenciales Neon (externa), que se reporta sin improvisar.
