# Subordinate — api-service-tests

**Repo/worktree:** `.agents/worktrees/api-service-tests`, rama `api-service-tests` (base `15dac7e`).
**Rol:** implementer (opencode). **Modo:** direct.

## Objetivo
Expandir la cobertura de tests **Vitest** de los servicios NestJS:
- `donations/service.ts`, `escrow/service.ts`, `custody/service.ts`, `materials/*`, `transparency/service.ts`, `identity/*`.
- Usar mocks de `IdentityDatabase`, Stellar (packages/stellar), `TrustlessWork` y Supabase.
- Cubrir caminos felices y errores (4xx/5xx, concurrencia, idempotencia).
- No tocar el comportamiento de producción.

## Alcance / archivos
- `apps/api/src/**/*.spec.ts` (o `test/`). Mantener los 69 tests existentes verdes.

## Fuera de alcance
- No tocar `apps/web`, `contracts`, `packages/shared` (salvo si hace falta un mock helper).

## Documentación

- Documentar la cobertura de services en `docs/engineering/testing.md` y referenciar el comando de test en `README.md`.

## Evidencia
- Archivos; `pnpm --filter @humanitarian-platform/api test` verde; `typecheck` verde.

## Verificación
- Worker verifica tests/typecheck; controller corre verificación final.

## Parada
- Ediciones fuera de alcance; tests que requieran red real (mockear); fallo repetido.
