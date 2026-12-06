# Evidencia — contracts-tests (implementer, opencode)

**Worktree:** `.agents/worktrees/contracts-tests` · rama `contracts-tests` (base `15dac7e`)
**Fecha:** 2026-12-05
**Rol:** implementer · **Modo:** direct
**Objetivo (subordinate):** generar tests de `contracts/donation-manager`
(Soroban/Rust): unit tests en `Env`, test de referencia con snapshot
(`test_snapshots/`), sin inventar funcionalidad; `cargo test --workspace` verde.

---

## 1. Qué se hizo

El contrato `donation-manager` es la plantilla oficial `hello` (sin
`__constructor`). La superficie actual es una sola función pública:
`hello(env, to) -> Vec<String>`.

### Tests generados (`contracts/donation-manager/src/test.rs`)

| Test | Qué cubre |
| --- | --- |
| `test_hello_greets_the_user` | `hello("Dev")` → `["Hello", "Dev"]` |
| `test_hello_with_empty_string_preserves_two_element_shape` | caso límite `hello("")` preserva forma `["Hello", ""]` |
| `test_hello_echoes_input_verbatim` | segundo elemento se eco verbatim (no-ASCII/espaciado, sin manglar) |
| `hello_reference_snapshot` | congela estado post-invocación (ledger/auth/events). contra `test_snapshots/reference/hello_snapshot.1.json` |

Decisiones:
- `test_env()` usa `Env::new_with_config(EnvTestConfig { capture_snapshot_at_drop: false })`
  para que los tests de comportamiento **no** ensucien `test_snapshots/`; solo el
  test de referencia congela snapshot explícitamente (`env.to_snapshot()` vs
  `Snapshot::read_file(...)`).
- Se eliminó `test_snapshots/test/test.1.json` (snapshot huérfano del antiguo test
  `test`, ya no generado por ningún test del suite nuevo).

### Documentación
- `docs/engineering/local-contract-testing.md`: sección "Estado actual del contrato
  y cobertura de tests" actualizada con los 4 tests y el patrón de snapshot.
- `README.md` (sección Contratos): se menciona el comando `make contracts-test`
  (alias `cargo test --workspace`) y el test de referencia con snapshot.

---

## 2. Archivos creados / modificados

| Path | Cambio |
| --- | --- |
| `contracts/donation-manager/src/test.rs` | modificado (suite de tests completa) |
| `contracts/donation-manager/test_snapshots/reference/hello_snapshot.1.json` | creado (snapshot de referencia) |
| `contracts/donation-manager/test_snapshots/test/test.1.json` | eliminado (huérfano) |
| `docs/engineering/local-contract-testing.md` | modificado (cobertura + snapshot) |
| `README.md` | modificado (comando + referencia a snapshot) |
| `evidence-contracts-tests.md` | este archivo |

Fuera de alcance respetado: no se tocó `apps/*` ni `packages/*`; no se modificó el contrato (`src/lib.rs` intacto).

---

## 3. Salida de verificación

### `cargo test --workspace` (raíz del repo)
```
running 4 tests
test test::test_hello_greets_the_user ... ok
test test::test_hello_with_empty_string_preserves_two_element_shape ... ok
test test::test_hello_echoes_input_verbatim ... ok
test test::hello_reference_snapshot ... ok

test result: ok. 4 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
```
**Exit code:** 0 · sin warnings de compilación.

### `cargo fmt --all -- --check`
Limpio (exit 0) tras aplicar `cargo fmt --all`.

### Typecheck
No aplica (Rust). Equivalente: `cargo test` compiló `lib` + `lib test` sin warnings.

---

## 4. Nota de incertidumbre

- El snapshot de referencia se generó con el propio `Env` de test (run determinista:
  un `register` + un `hello`). El contenido coincide con el formato del snapshot
  previo del repo (mismo hash WASM, protocol 29, `base_reserve` 0…), lo que sugiere
  estabilidad; pero **cualquier** cambio futuro en el contrato o en las versiones de
  `soroban-sdk` puede re-baselinear `hello_snapshot.1.json` — eso es justamente la
  señal que el test de referencia quiere detectar.
- No se corrió el gate `make contracts-test` (Podman rootless) por costo/tiempo en
  este worktree; el comando equivalente `cargo test --workspace` quedó verde en el
  host con toolchain stable (rustc 1.100.1, target `wasm32v1-none` instalado).

---

## 5. Estado

- Implementación completa según subordinate.
- `cargo test --workspace` verde (4 tests).
- Documentación actualizada.
- Pendiente de verificación del controller (verificación final) y decisión de merge.
