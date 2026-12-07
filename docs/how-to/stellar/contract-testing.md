---
rendering: static
title: Testing de contratos Soroban
description: Hub de pruebas para DonationManager y raise on-chain — paraguas de las técnicas de testing Soroban (unit, mocking, auth, events, integration, fork, fuzzing, differential, mutation, coverage, ledger snapshot).
---

# Testing de contratos Soroban

Índice oficial de Stellar: [Contract Testing](https://developers.stellar.org/docs/build/guides/testing/index). Esa página es la fuente; aquí **priorizamos este monorepo** (`contracts/donation-manager`, `packages/stellar`, `make contracts-test`).

**Contract Testing es el concepto paraguas** que agrupa todas las técnicas de abajo. El contrato **DonationManager** hoy es plantilla mínima (`hello` + test en `contracts/donation-manager/src/test.rs`). Cuando implementéis donaciones, roles y desembolsos on-chain, la misma pirámide aplica: primero unitarios en `Env`, luego mocking/auth/events, después integración con client/SDK y red local, y por último las técnicas pesadas (fork, fuzzing, differential, mutation, coverage, ledger snapshot).

> Los snippets son **patrones ilustrativos** (adaptados de la guía oficial); ajustá la firma exacta a la API actual del crate.

## Comando que ya usamos

```bash
make contracts-test    # cargo test --workspace en Podman (Rust + Stellar CLI)
make contracts-build   # WASM antes de deploy en Quickstart local
```

`make verify` y `make bootstrap` incluyen `contracts-test`. No hace falta `make stellar-up` para los unit tests en `Env`.

## Técnicas de testing (paraguas)

### Test unitarios (Unit Tests)

**Qué es:** Pruebas pequeñas que verifican una única pieza de funcionalidad de un contrato, ejecutadas en el mismo entorno Soroban del mainnet (`Env::default()`).

**Cuándo usarla en este repo:** Para probar la lógica pura del `DonationManager` (creación de campañas, cálculo de totales, reglas de desembolso) sin depender de la red ni de otros contratos. Es el grueso de `make contracts-test`.

**Ejemplo mínimo (patrón Env → register → client → assert):**

```rust
#![cfg(test)]
use soroban_sdk::Env;
use crate::{DonationManager, DonationManagerClient};

#[test]
fn test_new_campaign() {
    let env = Env::default();
    let contract_id = env.register(DonationManager, ());
    let client = DonationManagerClient::new(&env, &contract_id);

    // registrar una campaña y hacer assert del estado esperado
}
```

Profundidad: [Unit tests Soroban](./unit-tests) · [Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/unit-tests)

### Mocking (simulación de contratos dependientes)

**Qué es:** Técnica para simular el comportamiento de un contrato externo del que depende el que se está probando, aislando fallas a ese componente.

**Cuándo usarla en este repo:** El `DonationManager` probablemente interactúa con otros contratos (token SEP-41/SAC, oracle o contrato de disbursements). Al testear la lógica de `raise`/desembolso, podés mockear esos dependientes para no salir a la red.

**Ejemplo mínimo (mock de un trait/contrato):**

```rust
#![cfg(test)]
use soroban_sdk::{contract, contractimpl, Env};
use crate::Pause; // trait que define la interfaz del dependiente

mod notpaused {
    use super::*;
    #[contract]
    pub struct Mock;
    #[contractimpl]
    impl Pause for Mock {
        fn paused(_env: Env) -> bool { false }
    }
}
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/mocking)

### Test de autorización (require_auth)

**Qué es:** Pruebas que verifican la autorización (`require_auth`) esperada durante una invocación, usando `env.mock_all_auths()` y `env.auths()`.

**Cuándo usarla en este repo:** El `DonationManager` maneja fondos on-chain; sus rutas privilegiadas (desembolso, cierre de campaña, `admin`) deben verificar quién autoriza y con qué argumentos, para que solo el `Address` correcto las ejecute.

**Ejemplo mínimo:**

```rust
#[test]
fn test_auth() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(DonationManager, ());
    let client = DonationManagerClient::new(&env, &contract_id);
    let admin = Address::random(&env);

    client.disburse(&admin, &campaign_id, &amount);

    // verificar que admin autorizó la llamada esperada
    assert_eq!(env.auths(), /* AuthorizedInvocation esperado */);
}
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/test-contract-auth)

### Test de eventos

**Qué es:** Pruebas que verifican los eventos (`contractevent`) publicados por un contrato, comparando `env.events().all()` contra lo esperado.

**Cuándo usarla en este repo:** El `DonationManager` debería emitir eventos (`Contributed`, `Disbursed`, `CampaignCreated`) para trazabilidad on-chain. Estas pruebas garantizan que cada acción emita el evento correcto (contrato, topics, data) y mantienen un contrato de eventos estable para los consumidores.

**Ejemplo mínimo:**

```rust
#[test]
fn test_event() {
    let env = Env::default();
    let contract_id = env.register(DonationManager, ());
    let client = DonationManagerClient::new(&env, &contract_id);

    client.contribute(&campaign_id, &amount);

    assert_eq!(
        env.events().all(),
        vec![
            &env,
            (
                contract_id.clone(),
                (symbol_short!("CONTRIBUTED"), symbol_short!("contribute")).into_val(&env),
                amount.into_val(&env),
            ),
        ]
    );
}
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/test-contract-events)

### Integration tests

**Qué es:** Pruebas que integran componentes reales en lugar de mocks, usando el Soroban Rust SDK para registrar dependencias reales (fetch de mainnet/testnet o wasm local) en un `Env`.

**Cuándo usarla en este repo:** La lógica de desembolsos depende de tokens SEP-41 (SAC) y de roles/autorizaciones. En lugar de mockear el token, podés hacer `stellar contract fetch --id <token_id> > token.wasm` y registrarlo con `contractimport!` para verificar flujos reales (p. ej. transferencia de USDC a un beneficiario tras aprobación).

**Ejemplo mínimo:**

```rust
mod token {
    soroban_sdk::contractimport!(file = "token.wasm");
}

#[test]
fn test_desembolso_con_token_real() {
    let env = Env::default();
    let token_id = env.register(token::WASM, ());
    let token_client = token::Client::new(&env, &token_id);

    let contract_id = env.register(DonationManager, DonationManagerArgs::__constructor(&token_id));
    let client = DonationManagerClient::new(&env, &contract_id);
    // invocar y assert sobre el flujo
}
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/integration-tests)

### Fork testing

**Qué es:** Integración que usa un snapshot del ledger de mainnet/testnet (`stellar snapshot create`) para probar contra estado real de dependencias en un punto específico en el tiempo.

**Cuándo usarla en este repo:** Para reproducir incidentes de desembolsos o validar `DonationManager` contra el estado real de un token o contrato ya desplegado en mainnet (saldos, allowances, estados intermedios de una campaña). Útil para auditar por qué una transacción falló en producción.

**Ejemplo mínimo:**

```
stellar snapshot create --address C... --output json --out snapshot.json
```

```rust
#[test]
fn test_con_snapshot_de_mainnet() {
    let env = Env::from_ledger_snapshot_file("snapshot.json");
    let contract_id = env.register(DonationManager, DonationManagerArgs::__constructor(&token_id));
    let client = DonationManagerClient::new(&env, &contract_id);
    // assert sobre el comportamiento con datos reales
}
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/fork-testing)

### Fuzzing

**Qué es:** Proveer datos aleatorios (con `cargo-fuzz`/`cargo-afl` y property testing) para encontrar crashes, panics o violaciones de invariantes.

**Cuándo usarla en este repo:** Para fuzzear entradas críticas como importes de donación/desembolso (`u64`/`i128`), direcciones o IDs de campaña, asegurando invariantes (p. ej. que el desembolso nunca exceda lo recaudado, o que estados no válidos devuelvan error en vez de panic).

**Ejemplo mínimo (patrón `cargo-fuzz`):**

```rust
#![no_main]
use libfuzzer_sys::fuzz_target;
use soroban_donation_manager_contract::{DonationManager, DonationManagerClient};
use soroban_sdk::{testutils::arbitrary::{Arbitrary, arbitrary}, Env};

#[derive(Debug, Arbitrary)]
pub struct Input { pub amount: i128, }

fuzz_target!(|input: Input| {
    let env = Env::default();
    let id = env.register(DonationManager, ());
    let client = DonationManagerClient::new(&env, &id);
    // probar invariantes, p. ej. desembolso <= recaudado
});
```

```bash
cargo +nightly fuzz run --sanitizer=thread fuzz_target_1
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/fuzzing)

### Differential tests

**Qué es:** Comparar el comportamiento observable (retornos y eventos) de dos versiones de un contrato (desplegada vs. local) para detectar cambios no intencionados, usando `contractimport!` del wasm desplegado.

**Cuándo usarla en este repo:** Al refactorizar `DonationManager` (cambios de SDK, optimizaciones o cambios en `packages/stellar`), garantizando que la lógica de campañas/desembolsos no cambie frente a lo desplegado. Útil para validar backwards-compatibility antes de un release.

**Ejemplo mínimo:**

```rust
mod deployed {
    soroban_sdk::contractimport!(file = "contract.wasm");
}

#[test]
fn differential_test() {
    assert_eq!(
        { /* baseline: registrar deployed::WASM y capturar retornos + env.events().all() */ },
        { /* local: registrar DonationManager y capturar retornos + env.events().all() */ },
    );
}
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/differential-tests)

### Differential tests con snapshots

**Qué es:** Los tests de Soroban generan automáticamente un snapshot JSON por cada `Env` al final de cada test, capturando eventos y el estado final del storage del ledger. Detectan efectos secundarios no esperados comparando snapshots viejos contra nuevos.

**Cuándo usarla en este repo:** Para congelar el comportamiento del raise on-chain: si al tocar la lógica de desembolsos cambian snapshots de tests no relacionados (eventos de `contribute` o storage de `balance`), eso señala efectos colaterales. Se commitean los `test_snapshots/` y se difean ante cambios.

**Ejemplo mínimo:**

```rust
#![cfg(test)]
use soroban_sdk::Env;
use crate::{Contract, ContractClient};

#[test]
fn test_contribute() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    assert_eq!(client.contribute(...), 1);
    // Al final del test, el Env escribe automáticamente
    // test_snapshots/test_contribute.1.json
}
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/differential-tests-with-test-snapshots)

### Mutation testing (cargo-mutants)

**Qué es:** Modifica el código y verifica que los tests fallen cuando una línea cambia. Comparte objetivo con la cobertura, pero va más allá: detecta líneas cubiertas cuyas consecuencias no se aseveran.

**Cuándo usarla en este repo:** Para validar invariantes financieras del raise: que mutaciones en la aritmética de montos, en el cálculo de desembolsos o en las validaciones de auth hagan fallar los tests. Un `MISSED` indica un camino sin proteger.

**Ejemplo mínimo:**

```bash
cargo install --locked cargo-mutants
# dentro de contracts/donation-manager/
cargo mutants
# Salida: "MISSED src/lib.rs:14:9: replace ..." = código no testeado
# Los diffs de cada mutación quedan en mutants.out/diff/
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/mutation-testing)

### Cobertura de código (cargo-llvm-cov)

**Qué es:** Identifica qué líneas de código se ejecutan (y cuáles no) al correr los tests, dando una idea de cuánto del contrato está realmente probado.

**Cuándo usarla en este repo:** Para saber qué porcentaje de la lógica del raise (donaciones, desembolsos, autorizaciones, TTL) está cubierto por los tests del crate, y generar reportes HTML o LCOV para los IDEs. *No hay `make contracts-coverage` todavía; receta local:*

```bash
cargo install cargo-llvm-cov

# Stats por archivo
cargo llvm-cov test

# Reporte HTML
cargo llvm-cov test --html --open

# LCOV para el IDE (p. ej. Coverage Gutters en VSCode)
cargo llvm-cov test --lcov --output-path=lcov.info
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/code-coverage)

### Testing con ledger snapshots

**Qué es:** Testear contratos con una copia local de las entradas reales del ledger, cargada en el `Env` del test. Se crean con el CLI de Stellar recortando el alcance (contrato, cuentas, tokens).

**Cuándo usarla en este repo:** Es la forma correcta de testear contra datos reales de testnet: leer el balance de un donante, un valor de storage persistido, o verificar el estado real del contrato desplegado sin simular todo el flujo desde cero.

**Ejemplo mínimo:**

```bash
# Crear snapshot con alcance limitado
stellar snapshot create \
    --output json \
    --network testnet \
    --address <CONTRACT_ID> \
    --address alice \
    --address CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
```

```rust
#[test]
fn test_read_from_snapshot() {
    let env = Env::from_ledger_snapshot_file("../../snapshot.json");

    let contract_id = Address::from_str(
        &env,
        "CB5QCALXDP2N6H473AQBNIFEAPCNHWCIWOASRNGTHCSC4WNC3SOROBAN",
    );

    let client = ContractClient::new(&env, &contract_id);
    let value = client.get_value(&String::from_str(&env, "count"));
    assert_eq!(value, 123456);
}
```

[Enlace oficial](https://developers.stellar.org/docs/build/guides/testing/ledger-snapshot-testing)

## Orden práctico sugerido

1. Unit tests por función pública en `contracts/donation-manager/src/` (patrón en [unit-tests](./unit-tests)).
2. Auth y events en el mismo crate en cuanto el diseño del contrato los use.
3. Mocks solo donde una dependencia externa complique el setup.
4. Integration: `make stellar-up`, build WASM, invoke con Stellar CLI o cliente en `packages/stellar` — alinear con el change OpenSpec `raise-on-chain-cavos-minimal`.
5. A partir de ahí, subí un peldaño (fork, fuzzing, differential, mutation, coverage, ledger snapshot) solo cuando `make contracts-test` no cubra un caso que aparece con red viva o datos de producción.

## Qué no es gate del hackathon

- Fuzzing / mutation / fork en cada PR.
- Snapshots diferenciales obligatorios mientras el contrato siga siendo plantilla.
- Sustituir unit tests por solo probar en UI: la UI (`apps/web` + Cavos) valida el flujo; el contrato debe quedar verde con `make contracts-test`.

## Más lectura interna

- [Unit tests Soroban](./unit-tests) — profundidad del patrón `Env` + client.
- [Checklist post-clone](./clone-checklist) — incluye `contracts-test` en el onboarding.
- [Red local (Quickstart)](./local-network) — deploy e invoke contra `:8000`.
