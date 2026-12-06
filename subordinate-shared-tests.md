# Subordinate — shared-tests

**Repo/worktree:** `.agents/worktrees/shared-tests`, rama `shared-tests` (base `15dac7e`).
**Rol:** implementer (opencode). **Modo:** direct.

## Objetivo
Tests de `packages/shared`:
- `money.ts` (parseMoney/formatMoney), `trustless-work.ts` (address/amount/deployPayload/fundPayload), `qr-label.ts`, `materials.ts`, `geo-mail.ts`, `latam-geo.ts`, `transparency.ts`, `campaigns.ts`.

## Alcance / archivos
- `packages/shared/test/**` (o `*.spec.ts`). Build del paquete verde.

## Fuera de alcance
- No tocar `apps/*`, `contracts`; no cambiar el paquete.

## Documentación

- Documentar la cobertura de `packages/shared` en `docs/engineering/testing.md` y referenciar en `README.md`.

## Evidencia
- Archivos; test del paquete verde; `pnpm --filter @humanitarian-platform/shared build` verde.

## Verificación
- Worker verifica; controller corre verificación final.

## Parada
- Ediciones fuera de alcance; fallo repetido.
