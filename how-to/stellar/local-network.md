---
rendering: static
title: Stellar local (Quickstart)
description: Red standalone en localhost con Podman rootless y la Stellar CLI.
---

# Stellar local (Quickstart)

Para probar raises, RPC y Horizon sin testnet pública, levantamos **Quickstart** en `127.0.0.1:8000` con Podman rootless (imagen `stellar/quickstart`). Los unit tests de contratos, en cambio, corren en proceso con `Env` y **no** necesitan esta red.

## Comandos útiles

```bash
make stellar-up        # Quickstart --local + RPC
make stellar-status    # Comprueba Horizon y getHealth en RPC
make stellar-down
make contracts-test    # cargo test en contenedor
make bootstrap         # apps + contratos + stellar-up
```

| Servicio | URL |
| --- | --- |
| Horizon | http://127.0.0.1:8000/ |
| RPC | http://127.0.0.1:8000/rpc |
| Friendbot | http://127.0.0.1:8000/friendbot |
| Laboratory | http://127.0.0.1:8000/lab |

**Passphrase de esta red:** `Standalone Network ; February 2017`

### Por qué el passphrase lleva «February 2017»

No es una fecha de caducidad. En Stellar cada red se identifica con un **network passphrase** (texto público). Entra en el firmado de transacciones y en la cuenta raíz. Si tu cliente usa otro string, las firmas fallan.

Las redes «oficiales» suelen incluir un sello de fecha en el nombre (cuándo se fijó ese passphrase), no la versión del protocolo:

| Red | Passphrase |
| --- | --- |
| Pubnet | `Public Global Stellar Network ; September 2015` |
| Testnet | `Test SDF Network ; September 2015` |
| Futurenet | `Test SDF Future Network ; October 2022` |
| **Local (Quickstart `--local`)** | `Standalone Network ; February 2017` |

En modo local la clave raíz se deriva del hash del passphrase — es conocida a propósito, solo para desarrollo.

Si acabas de clonar, revisa también el [checklist del equipo](./clone-checklist).

## Configurar la CLI hacia localhost

Con la red arriba (`make stellar-up`), dentro del contenedor rust o en el host si tienes `stellar` instalado:

```bash
stellar network add local \
  --rpc-url http://127.0.0.1:8000/rpc \
  --network-passphrase "Standalone Network ; February 2017"

stellar keys generate alice --network local
stellar keys address alice
```

## Notas del equipo (referencias externas)

### Artículo dev.to (red standalone)

Puntos que ya adoptamos: Rust + target WASM, **Stellar CLI** (`cargo install --locked stellar-cli --features opt`), Quickstart en modo `--local` con RPC, health con `curl http://localhost:8000`, y flujo `stellar network add` + `stellar keys generate`.

Diferencias con artículos antiguos (Docker, `soroban/rpc`, `wasm32-unknown-unknown`): aquí usamos **Podman** (`make stellar-up`), RPC en `/rpc`, target `wasm32v1-none` y `stellar contract build`. Ver tabla interna del repo si comparáis con guías de 2024.

### Unit tests (documentación Stellar)

Los tests viven en Rust junto al contrato: `Env::default()`, registro, client, asserts. El `Env` no es un mock — es el mismo entorno Soroban que producción, con otro backend de storage. Detalle: [hub de testing](./contract-testing) y [unit-tests](./unit-tests).

### Skillcamp y CLI legacy

Algunos cursos aún muestran `soroban-cli` 20.x. En este monorepo el binario es **`stellar`** (Stellar CLI 30.x en Podman vía `.agents/scripts/podman-rust.sh`). Equivalencias habituales:

| Antes (`soroban-cli`) | Hoy (`stellar`) |
| --- | --- |
| `soroban config network add` | `stellar network add` |
| `soroban config identity generate` | `stellar keys generate` |
| `soroban config identity address` | `stellar keys address` |
| Friendbot testnet SDF | Local: `http://127.0.0.1:8000/friendbot` tras `make stellar-up` |

## Enlaces

1. [Setup Standalone/Local Stellar (dev.to)](https://dev.to/riojos/setup-your-own-standalonelocal-stellar-blockchain-to-test-different-smart-contracts-dapps-3dhh)
2. [Contract Testing — Stellar Developer Docs](https://developers.stellar.org/docs/build/guides/testing/index)
3. [Skillcamp — development environment](https://www.skillcamp.dev/courses/build-on-stellar/stellar-setting-up-the-development-environment)

Upstream: [stellar/quickstart](https://github.com/stellar/quickstart) · [Network modes](https://developers.stellar.org/docs/tools/quickstart/network-modes).