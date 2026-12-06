# Evidencia — Capa de Adapters (C)

**Contrato:** `.agents/worktrees/adapter-layer/subordinate-adapter-layer.md`
**Rama:** `adapter-layer`
**Worktree:** `.agents/worktrees/adapter-layer`
**Baseline:** `4e99319`
**Fecha:** 2026-12-05

## Objetivo (del contrato)

Introducir una capa de puertos/adaptadores de acceso a datos en el API NestJS,
de modo que el dominio dependa de interfaces y no de `pg` en crudo. Las
features nativas de Postgres quedan dentro del adapter. No cambia semántica ni
SQL resultante.

## Cambios realizados

### Donations (contexto canónico) ✅

| Archivo | Rol |
| --- | --- |
| `apps/api/src/donations/repository.ts` | **Puerto:** tipos (`Attempt`, `CampaignContribution`, `TargetRow`), interfaz `DonationsTx` y clase abstracta `DonationsRepository` (token DI). |
| `apps/api/src/donations/postgres.repository.ts` | **Adapter Postgres:** `PostgresDonationsTx` (recibe `PoolClient`) + `PostgresDonationsRepository` (usa `IdentityDatabase.transaction`). Todo el SQL nativo vive acá. |
| `apps/api/src/donations/service.ts` | Ahora inyecta `@Inject(DonationsRepository)`; ya **no** importa `PoolClient` ni ejecuta `db.query` directo. |
| `apps/api/src/donations/donations.module.ts` | Registra `{ provide: DonationsRepository, useClass: PostgresDonationsRepository }`. |

**SQL movido intacto** (dentro del adapter): `pg_advisory_xact_lock`,
`hashtextextended`, casts `::uuid`/`::text`, `interval '30 seconds'`, y el
`select *` de `donation_targets` (jsonb). El join de `campaign_contributions`
sin cambios.

**Comportamiento preservado:** mismos mensajes de excepción y mismos tipos de
respuesta. La transacción sigue siendo `IdentityDatabase.transaction`, usada
internamente por el adapter. `DonationsService` mantiene las reglas de negocio
(validaciones, llamadas a Stellar/Trustless Work, excepciones de dominio).

## Verificación

| Check | Resultado |
| --- | --- |
| `pnpm --filter @humanitarian-platform/api typecheck` | ✅ verde |
| `pnpm --filter @humanitarian-platform/api test` (Vitest) | ✅ 7 files, 69 tests passed |
| `pnpm --filter @humanitarian-platform/api lint` (eslint) | ✅ sin errores |
| `pnpm build` (turbo: packages → apps) | ✅ verde (api + web) |
| `git status` | sólo archivos de donations + doc + evidencias |

## Incertidumbre restante (no migrado)

El refactor se completó al 100% para **Donations** (contexto canónico). El
patrón **no** se extendió a los demás contextos por alcance/esfuerzo; se
documenta el inventario de sitios a migrar y el TODO en
`docs/engineering/adapters.md`:

- `apps/api/src/identity/service.ts` (wallets/profiles, SAVEPOINTs, challenges, geo-prefs)
- `apps/api/src/custody/service.ts`
- `apps/api/src/materials/service.ts`, `tracking.service.ts`
- `apps/api/src/campaigns/service.ts`

No se dejó ningún refactor a medias que rompa builds.

## Fuera de alcance (respetado)

- No se cambió SQL ni esquema.
- No se tocó `apps/web`.
- No se migró DB a Neon (otra rama).
- No se tocó el script de symlink (otra rama).
- No se tocaron cambios de otros worktrees.
