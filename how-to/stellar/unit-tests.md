---
title: Unit tests Soroban
description: Probar contratos en Rust con Env::default — sin levantar Quickstart.
---

# Unit tests Soroban

Los unit tests comprueban **una pieza** del contrato a la vez. Van en el mismo crate Rust que el contrato. Rust ejecuta los tests en paralelo; cada test lleva su propio `Env` aislado.

La guía oficial está en [Unit Tests — Stellar Developer Docs](https://developers.stellar.org/docs/build/guides/testing/unit-tests).

## Patrón habitual (cuatro pasos)

1. Crear el entorno: `let env = Env::default();`
2. Registrar el contrato: `env.register(MyContract, ())` (con argumentos de constructor si hace falta)
3. Llamar vía client generado: `MyContractClient::new(&env, &contract_id)`
4. Comprobar: `assert_eq!(…)`

```rust
#![cfg(test)]
use soroban_sdk::Env;
use crate::{IncrementContract, IncrementContractClient};

#[test]
fn test() {
    let env = Env::default();
    let contract_id = env.register(IncrementContract, ());
    let client = IncrementContractClient::new(&env, &contract_id);

    assert_eq!(client.increment(), 1);
    assert_eq!(client.increment(), 2);
    assert_eq!(client.increment(), 3);
}
```

Ejemplo upstream: [soroban-examples/increment/src/test.rs](https://github.com/stellar/soroban-examples/blob/main/increment/src/test.rs).

El `Env` de tests **no es una simulación barata**: es el mismo entorno Soroban que en mainnet, con utilidades de test y otro almacenamiento. En este repo mirá `contracts/donation-manager/src/test.rs`.

## Correrlos en el monorepo

```bash
make contracts-test
```

Eso ejecuta `cargo test --workspace` dentro del contenedor Rust de Podman.

No necesitas Quickstart para estos tests. Cuando quieras red + deploy en local, seguí [Red local (Quickstart)](./local-network).