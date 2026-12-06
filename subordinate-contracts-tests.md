# Subordinate — contracts-tests

**Repo/worktree:** `.agents/worktrees/contracts-tests`, rama `contracts-tests` (base `15dac7e`).
**Rol:** implementer (opencode). **Modo:** direct.

## Objetivo
Generar tests de `contracts/donation-manager` (Soroban/Rust):
- Unit tests en `Env` para la superficie actual (`hello`, constructor si existe) usando `soroban_sdk` testutils.
- Un test de referencia con snapshot (patrón `test_snapshots/`) para congelar comportamiento.
- No inventar funcionalidad; el contrato es plantilla.

## Alcance / archivos
- `contracts/donation-manager/src/test.rs`, posible `tests/` (integration) y `test_snapshots/`.
- `cargo test --workspace` debe quedar verde.

## Fuera de alcance
- No tocar `apps/*` ni `packages/*`. No cambiar el contrato.

## Documentación

- Documentar la cobertura/tests de contracts en `docs/engineering/local-contract-testing.md` y mencionar el comando en `README.md` (scripts).

## Evidencia
- Archivos creados; salida de `cargo test`; typecheck no aplica (Rust). Nota de incertidumbre.

## Verificación
- Worker verifica `cargo test`; controller corre verificación final.

## Parada
- Ediciones fuera de alcance; fallo repetido; no degradar el contrato.
