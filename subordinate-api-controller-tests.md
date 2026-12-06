# Subordinate — api-controller-tests

**Repo/worktree:** `.agents/worktrees/api-controller-tests`, rama `api-controller-tests` (base `15dac7e`).
**Rol:** implementer (opencode). **Modo:** direct.

## Objetivo
Tests de controladores/HTTP (supertest + Nest testing) para los endpoints `v1`:
- `donations` (preview/prepare/submit, balance, history, receipt), `escrow` (deploy/fund/send-transaction), `custody`, `materials`, `transparency`, `identity`.
- Mockear `SupabaseSession` y services; validar códigos y esquemas de respuesta.
- Cubrir 401/400/409/503 según corresponda.

## Alcance / archivos
- `apps/api/test/**` (Vitest e2e). No tocar la implementación.

## Fuera de alcance
- No tocar `apps/web`, `contracts`, ni la lógica de services.

## Documentación

- Documentar la cobertura de controladores/endpoints en `docs/engineering/testing.md` y referenciar en `README.md`.

## Evidencia
- Archivos; `pnpm --filter @humanitarian-platform/api test` verde; `typecheck` verde.

## Verificación
- Worker verifica; controller corre verificación final.

## Parada
- Ediciones fuera de alcance; fallo repetido; dependencia de red real.
