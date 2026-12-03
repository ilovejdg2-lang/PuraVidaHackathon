# Humanitarian Platform

Monorepo inicial para separar el frontend, el backend, los paquetes compartidos y los contratos Soroban. Esta etapa solo deja el proyecto compilando. No incluye lógica de negocio, pantallas completas ni el contrato `DonationManager`.

## Requisitos previos

- Node.js `24.9.0` (ver `.nvmrc`)
- pnpm `11.1.2`
- Rust stable, con el target `wasm32v1-none` (`rust-toolchain.toml` lo declara)
- Stellar CLI `30.0.1` para compilar el contrato a WASM. `soroban-sdk` 29 lo exige durante el build del contrato
- Cargo, incluido con Rust

El target de WebAssembly se instala con:

```bash
rustup target add wasm32v1-none
```

Stellar CLI en Windows, macOS o Linux: [instalación oficial](https://developers.stellar.org/docs/tools/cli/install-cli). La versión usada por este repositorio es la `30.0.1`.

## Estructura

```text
apps/web                  Next.js (App Router)
apps/api                  NestJS
packages/shared           Tipos compartidos entre web y API
packages/stellar          Integración con @stellar/stellar-sdk
packages/config           TypeScript y ESLint compartidos
contracts/donation-manager  Crate Soroban (plantilla oficial, sin lógica de donaciones)
```

El `Cargo.toml` de la raíz es el workspace de Rust que genera `stellar contract init`. Las aplicaciones Node no dependen de ese workspace.

## Arquitectura

Las aplicaciones no comparten código de presentación ni de infraestructura.

- `apps/web` y `apps/api` pueden depender de `@humanitarian-platform/shared`.
- Ninguna aplicación depende de `@humanitarian-platform/stellar`.
- Los casos de uso del backend no deben importar el SDK de Stellar. Esa integración queda aislada en `packages/stellar` para una capa de infraestructura posterior.
- `contracts/donation-manager` no forma parte del grafo de pnpm.

## Instalación

```bash
pnpm install --frozen-lockfile
pnpm build
```

`pnpm build` compila los paquetes TypeScript, Next.js y NestJS. No compila el contrato WASM.

## Scripts

| Comando | Uso |
| --- | --- |
| `pnpm dev` | Compila los paquetes y levanta web (`3000`) y API (`3001`) |
| `pnpm dev:web` | Solo el frontend |
| `pnpm dev:api` | Solo el backend |
| `pnpm build` | Compilación de apps y paquetes |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Comprobación de tipos |
| `pnpm contracts:check` | `cargo check` del workspace, incluidos los tests |
| `pnpm contracts:build` | Compila el WASM con Stellar CLI |

## Contratos

`contracts/donation-manager` salió de `stellar contract init --name donation-manager`. Conserva el ejemplo `hello` de la plantilla oficial para que el crate compile. El contrato `DonationManager` y cualquier flujo de donación o despliegue quedan pendientes.

```bash
cargo check --workspace --all-targets
cargo test --workspace
stellar contract build
```

`soroban-sdk` 29 rechaza `cargo build --target wasm32v1-none`. El SDK exige que Stellar CLI `30.0.1` haga el build, porque después optimiza la especificación del contrato. `cargo check` sin target WASM sí valida la crate y sus tests.

## Versiones de referencia

- Node.js 24.9.0 y pnpm 11.1.2
- Next.js 16.5.0, React 19.3.1 y TypeScript 5.9.3 en web y paquetes
- NestJS 12.6.3 y TypeScript 6.0.3 en la API
- ESLint 10.16.0 y typescript-eslint 8.74.0
- `@stellar/stellar-sdk` 17.5.0
- `soroban-sdk` 29.0.1, Rust stable (`1.100.0` en la verificación local) y Stellar CLI 30.0.1
