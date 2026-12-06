# Evidencia — api-service-tests

**Contrato:** `.agents/worktrees/api-service-tests/subordinate-api-service-tests.md`
**Rama:** `api-service-tests` (worktree) · **Fecha:** 2026-12-05

## Objetivo

Expandir la cobertura Vitest de los servicios NestJS (`donations`, `escrow`,
`custody`, `materials`, `transparency`, `identity`) usando mocks de
`IdentityDatabase`, Stellar (`packages/stellar`), `TrustlessWork` y Supabase,
sin tocar comportamiento de producción.

## Resultado

| Métrica | Antes | Después |
| --- | --- | --- |
| Archivos de test (`*.spec.ts`) | 7 | 12 |
| Tests totales | 69 ✅ | **150 ✅** |
| Services bajo test directo (Nest) | − | donations, escrow, custody, materials, transparency, identity |

- Se agregaron 5 archivos de test nuevos:
  - `apps/api/src/donations/donations.spec.ts` (28)
  - `apps/api/src/escrow/escrow.spec.ts` (6)
  - `apps/api/src/materials/materials.service.spec.ts` (14)
  - `apps/api/src/transparency/transparency.service.spec.ts` (14)
  - `apps/api/src/identity/identity.service.spec.ts` (14)
- Se amplió `apps/api/src/custody/custody.spec.ts` con casos felices
  (prepareDeploy, submitDeploy→ready, request, submitApproval).

## Verificación

| Gate | Resultado |
| --- | --- |
| `pnpm --filter @humanitarian-platform/api test` (Vitest) | ✅ 12 archivos / 150 tests |
| `pnpm --filter @humanitarian-platform/api typecheck` (`tsc --noEmit`) | ✅ exit 0 |
| `pnpm --filter @humanitarian-platform/api lint` (`eslint .`) | ✅ exit 0 |

Los 69 tests preexistentes siguen verdes dentro de los 150.

## Archivos tocados

Sin cambios de producción: solo se **agregaron** specs y **documentación**.

- `apps/api/src/donations/donations.spec.ts` (nuevo)
- `apps/api/src/escrow/escrow.spec.ts` (nuevo)
- `apps/api/src/materials/materials.service.spec.ts` (nuevo)
- `apps/api/src/transparency/transparency.service.spec.ts` (nuevo)
- `apps/api/src/identity/identity.service.spec.ts` (nuevo)
- `apps/api/src/custody/custody.spec.ts` (ampliado)
- `docs/engineering/testing.md` (nuevo — documenta cobertura y comandos)
- `README.md` (referencia el comando de test del API)

## Notas técnicas

- Se mockea `@humanitarian-platform/stellar` con `vi.mock` + `vi.hoisted`
  (p. ej. `donationBalance`, `inspectDepositEnvelope`,
  `verifyPreparedTestnetTransaction`, `verifyCavosMessage`).
- La base de datos se reemplaza por `{ query: vi.fn() }` que despacha por
  contenido SQL; `IdentityDatabase.transaction` corre `fn(client)` con ese
  cliente fake.
- Los helpers puros de `@humanitarian-platform/shared` se usan reales.
- No se usa red real, Postgres, Stellar, Trustless Work ni Supabase en tests.
