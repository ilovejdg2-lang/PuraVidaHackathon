# Subordinate — Capa de Adapters (C)

**Repo:** `/home/kvttvrsis/Documentos/GitHub/lapc506/PuraVidaHackathonStellar2026` (worktree `.agents/worktrees/adapter-layer`, branch `adapter-layer`).
**Rol:** implementer (opencode). **Modo:** direct.
**Objetivo:** introducir una **capa de puertos/adaptadores de acceso a datos** en el API NestJS, de modo que el dominio dependa de interfaces y no de `pg` en crudo. Las features nativas de Postgres (pg_advisory_xact_lock, hashtextextended, casts ::uuid/::text, jsonb, interval) quedan **dentro del adapter Postgres**. No cambia la semántica ni el SQL resultante.

## Diseño objetivo (patrón)
- **Puerto (port):** interfaz por bounded context en `apps/api/src/<context>/repository.ts` (p.ej. `DonationsRepository`).
- **Adapter Postgres:** implementación en `apps/api/src/<context>/postgres.repository.ts` que recibe `IdentityDatabase` (transacción/pool ya existente) y ejecuta las queries (con el SQL nativo actual).
- **Inyección:** cada módulo registra el adapter como provider y lo inyecta en el service vía token/interfaz. El service ya **no** importa `type { PoolClient } from 'pg'` ni ejecuta `db.query` directo.

## Referencia obligatoria: convertir DONATIONS (contexto canónico)
- `apps/api/src/donations/service.ts` hoy usa `this.database.transaction(async (db) => db.query(...))` (preview/prepare/submit/balance/history/receipt/verify). Mover esas queries a `postgres.repository.ts` y hacer que `DonationsService` dependa de `DonationsRepository`.
- Preservar comportamiento y tipos de respuesta. `make` / `pnpm --filter api typecheck` y tests (Vitest) deben quedar verdes.
- La transacción sigue siendo `IdentityDatabase.transaction`; el adapter la usa internamente.

## Alcance extensible (solo si el esfuerzo lo permite)
- Extender el mismo patrón a `custody`, `materials`, `campaigns`, `identity` (wallets/profiles). Si no alcanza, dejar un `TODO` claro en el PR y en un doc `docs/engineering/adapters.md` con el inventario de sitios a migrar, **sin** dejar el refactor a medias que rompa builds.

## Fuera de alcance
- No cambiar SQL ni esquema. No tocar `apps/web`. No migrar DB a Neon (eso es otra rama). No tocar el script de symlink (otra rama).

## Archivos reclamados
- `apps/api/src/<context>/repository.ts`, `apps/api/src/<context>/postgres.repository.ts`, módulos y services de los contextos convertidos, tests asociados, doc de arquitectura.

## Dependencias
- Baseline commiteado `4e99319` (incluye el refactor escrow→API reciente: `DonationsService` con preview/prepare/submit, `EscrowModule`, `TrustlessWork` exportado). Trabajar sobre ese estado.

## Evidencia esperada
- Diff; `pnpm --filter @humanitarian-platform/api typecheck` verde; tests relevantes verdes; doc de adapters; incertidumbre restante (sitios no migrados).

## Verificación
- El worker verifica typecheck/tests; el controller corre verificación final y revisión de diff.

## Condiciones de parada
- Ediciones fuera de alcance; cambio de semántica SQL; fallo repetido; romper builds/tests sin poder resolverlo. Preservar cambios de otros worktrees.
