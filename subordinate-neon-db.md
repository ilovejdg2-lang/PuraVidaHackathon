# Subordinate — Neon DB (A)

**Repo:** `/home/kvttvrsis/Documentos/GitHub/lapc506/PuraVidaHackathonStellar2026` (worktree `.agents/worktrees/neon-db`, branch `neon-db`).
**Rol:** implementer (opencode). **Modo:** direct.
**Objetivo:** preparar el backend para usar **Neon (Postgres)** como base de datos, **sin cambiar SQL ni semántica**. El auth sigue en Supabase por ahora.

## Alcance
- Conexión: asegurarse de que la API usa `DATABASE_URL` (vía `packages/shared/src/postgres.ts` y `apps/api/src/identity/database.ts`) y que no hay dependencia del host de Supabase para la DB.
- Migraciones: proveer un script/instrucciones para aplicar `supabase/migrations/*.sql` (SQL plano, compatible Postgres) a un proyecto Neon. No modificar el SQL.
- Env/documentación: actualizar ejemplos de `.env`/docs (`docs/how-to/`, `README.md`) con `DATABASE_URL` y `DATABASE_SSL_CA` de Neon, dejando claro que `SUPABASE_URL` sigue siendo necesario para auth.
- Verificación: `pnpm --filter @humanitarian-platform/api typecheck` verde; documentar el paso de aplicar migraciones. La verificación en vivo contra un proyecto Neon real queda pendiente de credenciales (externas).

## Fuera de alcance
- No migrar el auth (Supabase) — eso es otra tarea.
- No cambiar SQL, queries, ni esquema.
- No tocar `apps/web`.

## Archivos reclamados
- `packages/shared/src/postgres.ts` (solo si hace falta leer/comentar), `apps/api/src/identity/database.ts`, scripts de migración nuevos, docs/env.

## Dependencias
- Baseline commiteado: `4e99319` (refactor escrow→API). No revertir.

## Evidencia esperada
- Lista de archivos cambiados; comando de typecheck + resultado; script/instrucciones de migración; docs actualizadas; incertidumbre restante (credenciales Neon para verificación en vivo).

## Verificación
- El worker verifica typecheck; el controller corre integración/verificación final.

## Condiciones de parada
- Ediciones fuera de alcance; fallo repetido de comandos; falta de credenciales que bloquee (reportar, no improvisar). Preservar cambios de otros worktrees.
