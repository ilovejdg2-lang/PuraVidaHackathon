# Subordinate — web-tests

**Repo/worktree:** `.agents/worktrees/web-tests`, rama `web-tests` (base `15dac7e`).
**Rol:** implementer (opencode). **Modo:** direct.

## Objetivo
Tests de `apps/web`:
- `src/escrow/proxy.ts` y `guard.ts` (origen, flujos campaign/demo, API key).
- Helpers puros (platform.ej. `src/campaigns/api.ts`, `src/materials/api.ts`) con fetch mockeado.
- Mantener `test:escrow` existente verde; no agregar framework de componentes si no existe.

## Alcance / archivos
- `apps/web/src/**/*.test.mjs` / `.spec.ts`; ajustar `package.json` si es estrictamente necesario para correr los tests.

## Fuera de alcance
- No tocar `apps/api`, `contracts`, `packages/*`; no cambiar comportamiento.

## Documentación

- Documentar los tests de web en `docs/engineering/testing.md` y referenciar `test:escrow` en `README.md`.

## Evidencia
- Archivos; `pnpm --filter @humanitarian-platform/web test:escrow` (y los nuevos) verde; `typecheck` verde.

## Verificación
- Worker verifica; controller corre verificación final.

## Parada
- Ediciones fuera de alcance; fallo repetido.
