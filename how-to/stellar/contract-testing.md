---
title: Testing de contratos Soroban
description: Hub de pruebas para DonationManager y raise on-chain — qué hacer en el hackathon y qué dejar para después.
---

# Testing de contratos Soroban

Índice oficial de Stellar: [Contract Testing](https://developers.stellar.org/docs/build/guides/testing/index). Esa página es la fuente; aquí solo priorizamos **este monorepo** (`contracts/donation-manager`, `packages/stellar`, `make contracts-test`).

El contrato **DonationManager** hoy es plantilla mínima (`hello` + test en `contracts/donation-manager/src/test.rs`). Cuando implementéis donaciones, roles y desembolsos on-chain, la misma pirámide de pruebas aplica: primero unitarios en `Env`, luego integración con client/SDK y red local.

## Comando que ya usamos

```bash
make contracts-test    # cargo test --workspace en Podman (Rust + Stellar CLI)
make contracts-build   # WASM antes de deploy en Quickstart local
```

`make verify` y `make bootstrap` incluyen `contracts-test`. No hace falta `make stellar-up` para los unit tests en `Env`.

## Ahora — hackathon / DonationManager

Estos temas encajan con la fase raise on-chain + Cavos. Profundidad en nuestro how-to donde existe; el resto enlaza a Stellar.

| Tema | Para qué en este repo | Doc oficial | Notas del equipo |
| --- | --- | --- | --- |
| **Unit tests** | Reglas de negocio del contrato aisladas: montos, estados del raise, validaciones | [Unit Tests](https://developers.stellar.org/docs/build/guides/testing/unit-tests) | [Unit tests Soroban](./unit-tests) |
| **Mocking** | Simular otro contrato o token (p. ej. SAC / contrato vecino) sin desplegar todo el grafo | [Mocking](https://developers.stellar.org/docs/build/guides/testing/mocking) | Cuando `donation-manager` llame a assets u otros contratos |
| **Test authorization** | Quién puede donar, pausar un raise o ejecutar desembolso (`require_auth`, roles de operador) | [Test Authorization](https://developers.stellar.org/docs/build/guides/testing/test-contract-auth) | Imprescindible en cuanto haya permisos en el contrato |
| **Test events** | Indexadores y `packages/stellar`: comprobar eventos de donación / cierre de campaña | [Test Events](https://developers.stellar.org/docs/build/guides/testing/test-contract-events) | Añadir tests cuando el contrato emita eventos |
| **Integration tests** | Contrato real + dependencias reales en el mismo `Env`, o flujo deploy → invoke con [Quickstart](./local-network) | [Integration Tests](https://developers.stellar.org/docs/build/guides/testing/integration-tests) | Puente entre `contracts-test` y demo en `apps/web` |
| **Code coverage** | Ver qué ramas de `donation-manager` no ejecuta ningún test | [Code Coverage](https://developers.stellar.org/docs/build/guides/testing/code-coverage) | Sin target `make` aún; ver sección abajo |

### Orden práctico sugerido

1. Unit tests por función pública en `contracts/donation-manager/src/` (patrón en [unit-tests](./unit-tests)).
2. Auth y events en el mismo crate en cuanto el diseño del contrato los use.
3. Mocks solo donde una dependencia externa complique el setup.
4. Integration: `make stellar-up`, build WASM, invoke con Stellar CLI o cliente en `packages/stellar` — alinear con el change OpenSpec `raise-on-chain-cavos-minimal`.

### Cobertura (ligero, sin inventar CI)

No hay `make contracts-coverage` todavía. Cuando queráis un vistazo local, dentro del mismo contenedor Rust que usa `make contracts-test`:

```bash
# Mismo entorno que podman-rust.sh; ajustad flags según la guía oficial de cobertura
RUSTFLAGS="-C instrument-coverage" cargo test --workspace
```

Seguid la receta actual en [Code Coverage](https://developers.stellar.org/docs/build/guides/testing/code-coverage); si el equipo adopta un comando fijo, lo documentamos aquí y en el `Makefile`.

## Después — cuando el contrato sea real o vayáis a mainnet

No hace falta dominarlo en la primera semana. Usad estas guías cuando el riesgo o la complejidad lo justifiquen.

| Tema | Cuándo tiene sentido aquí | Doc oficial |
| --- | --- | --- |
| **Fork testing** | Comparar comportamiento contra estado importado de una red pública (p. ej. assets o cuentas reales en testnet) | [Fork Testing](https://developers.stellar.org/docs/build/guides/testing/fork-testing) |
| **Fuzzing** | Muchas entradas aleatorias en lógica de montos, límites o iteraciones de desembolso | [Fuzzing](https://developers.stellar.org/docs/build/guides/testing/fuzzing) |
| **Differential tests** | Detectar cambios no deseados al refactorizar `donation-manager` | [Differential Tests](https://developers.stellar.org/docs/build/guides/testing/differential-tests) |
| **Differential + snapshots** | Congelar salida de tests; el repo ya puede generar `contracts/donation-manager/test_snapshots/` al correr tests con snapshots habilitados | [Differential Tests with Test Snapshots](https://developers.stellar.org/docs/build/guides/testing/differential-tests-with-test-snapshots) |
| **Mutation testing** | Saber si los tests realmente fallan cuando rompés el contrato a propósito | [Mutation Testing](https://developers.stellar.org/docs/build/guides/testing/mutation-testing) |
| **Ledger snapshot testing** | Reproducir escenarios con ledger prefabricado (más pesado que `Env::default()` en unit tests) | [Testing with Ledger Snapshot](https://developers.stellar.org/docs/build/guides/testing/ledger-snapshot-testing) |

Regla simple: **si `make contracts-test` no cubre un caso que solo aparece con red viva o datos de producción**, subís un peldaño en esta tabla — no antes.

## Qué no es gate del hackathon

- Fuzzing / mutation / fork en cada PR.
- Snapshots diferenciales obligatorios mientras el contrato siga siendo plantilla.
- Sustituir unit tests por solo probar en UI: la UI (`apps/web` + Cavos) valida el flujo; el contrato debe quedar verde con `make contracts-test`.

## Más lectura interna

- [Checklist post-clone](./clone-checklist) — incluye `contracts-test` en el onboarding.
- [Red local (Quickstart)](./local-network) — deploy e invoke contra `:8000`.
- [Unit tests Soroban](./unit-tests) — profundidad del patrón `Env` + client.