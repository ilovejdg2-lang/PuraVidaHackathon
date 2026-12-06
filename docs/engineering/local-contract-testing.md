# Local testing de contratos — pruebas y experimentos (2026-12-05)

Documento de trabajo: qué se probó, cómo, resultados y hallazgos del **testing
local de contracts** (`contracts/*`, Soroban/Rust) en este monorepo.

Referencia de técnicas: [how-to/stellar/contract-testing](../how-to/stellar/contract-testing)
(unit → mocking → auth/events → integration → fork/fuzz/differential/mutation/coverage/ledger snapshots).

## Entorno / tooling

| Tool | Versión | Dónde |
| --- | --- | --- |
| `stellar` CLI | 30.0.1 | imagen de contenedor Rust (`podman-rust.sh` la instala en caché `~/.cache/humanitarian-platform/stellar-cli-30.0.1`) |
| `stellar` CLI local | 30.0.1 (alineado con contenedor/CI) | `~/.cargo/bin/stellar` |
| Imagen Rust | `rust:1.85-bookworm` | Podman rootless |
| `cargo` / `rustup` | stable + target `wasm32v1-none` | contenedor + local |

## Comandos del Makefile

| Objetivo | Comando | Notas |
| --- | --- | --- |
| Test unitarios (Env) | `make contracts-test` | `cargo test --workspace` en Podman |
| Check del workspace | `make contracts-check` | `cargo check --workspace --all-targets` en Podman |
| Build WASM | `make contracts-build` | `stellar contract build` |
| Gate combinado | `make verify` / `make bootstrap` | incluyen `contracts-test` |

## Experimentos y hallazgos

### 1. `contracts-check` fallaba: `cargo: command not found` (dentro del contenedor)
- **Síntoma:** `error 127` en `make contracts-check`.
- **Causa raíz:** `podman-rust.sh` ejecuta `bash -lc` (login shell); el perfil de
  login resetea `PATH` y se pierde `/usr/local/cargo/bin` (donde vive `cargo` en la
  imagen `rust:1.85-bookworm`). Sin `-l`, `cargo` está presente.
- **Fix:** `export PATH=/usr/local/cargo/bin:/opt/stellar-cli/bin:$PATH` en el script.

### 2. Instalación de `stellar-cli 30.0.1` en caché fallaba: feature `opt`
- **Síntoma:** `cargo install --locked stellar-cli --version 30.0.1 --features opt`
  fallaba: *"the package 'stellar-cli' does not contain this feature: opt"*.
- **Causa raíz:** la feature `opt` no existe en `stellar-cli` v30 (se eliminó/renombró).
- **Fix:** quitar `--features opt` del script `podman-rust.sh`.

### 3. Estado actual del contrato y cobertura de tests
- `contracts/donation-manager` es plantilla mínima (`hello` + `test.rs`).
- **Cobertura unit actual** (`src/test.rs`, `soroban_sdk` testutils, `Env`):
  - `test_hello_greets_the_user` — `hello("Dev")` → `["Hello", "Dev"]`.
  - `test_hello_with_empty_string_preserves_two_element_shape` — caso límite
    `hello("")` conserva la forma `["Hello", ""]`.
  - `test_hello_echoes_input_verbatim` — el segundo elemento se eco verbatim
    (incluye no-ASCII/espaciado, no se mangla).
  - `hello_reference_snapshot` — test de referencia que congela el estado
    post-invocación (ledger, auth, events) en
    `test_snapshots/reference/hello_snapshot.1.json`; si la lógica o el layout
    de storage derivan, el test falla con diff en vez de cambiar en silencio.
- La plantilla hoy **no tiene `__constructor`**: los tests registran el contrato
  con su estado default (`env.register(Contract, ())`).
- Los tests de comportamiento desactivan `capture_snapshot_at_drop` para no
  ensuciar `test_snapshots/`; solo el test de referencia congela snapshot.
- Las técnicas pesadas (fork, fuzzing, differential, mutation, coverage) quedan
  para cuando el contrato `DonationManager` real tenga lógica (roles,
  desembolsos, eventos).
- Orden sugerido al implementar: unit por función pública → auth/events → mocks solo
  donde haya dependencia externa → integración con red local (`make stellar-up`) y
  `packages/stellar` → técnicas pesadas solo si `make contracts-test` no cubre el caso.

## Evidencia de la corrida
- Logs de `podman-rust-*` en `~/.local/share/humanitarian-platform/logs/`.
- El gate `make contracts-check` (post-fix) estaba **en verificación** al momento de
  escribir este documento; su resultado final se registra cuando termine.

## Pendiente
- Confirmar `make contracts-check` verde tras los fixes.
- Confirmar `stellar --version` local → 30.0.1 (alineación con el contenedor).
- Cuando exista `DonationManager` real: ampliar tests según la pirámide del
  contract-testing.
