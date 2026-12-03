# Humanitarian Platform

Monorepo de la **Humanitarian Platform** (PuraVida / Stellar Hackathon 2026): presentación, API, paquetes compartidos e infraestructura on-chain, más contratos Soroban.

Esta entrega deja **tokens grayscale SSOT** (`tokens/tokens.json` → Holocron + MUI + Pele), layout Holocron full-width, Diátaxis (How-to / Desarrollo / API Reference / Modelo de Negocio) y el primer OpenSpec para `/opsx-apply`.

## Requisitos previos

- Node.js `24.9.0` (ver `.nvmrc`)
- pnpm `11.1.2`
- Rust stable + target `wasm32v1-none`
- Stellar CLI `30.0.1` (`stellar contract build`)
- OpenSpec CLI `≥ 1.10` (`openspec`) para propose/apply en este repo

## Estructura (nombres de producto)

```text
apps/web                     Presentación — Humanitarian Web
apps/api                     Adaptador HTTP / Application API
packages/shared              Tipos compartidos (dominio liviano)
packages/stellar             Infraestructura Stellar (SDK) — no importar desde use-cases
packages/config              Tooling TS/ESLint
contracts/donation-manager   Contrato on-chain (Rust / Soroban)
business/                    Business Brain + BMC + JTBD (Holocron)
tokens/                      Design tokens SSOT (grayscale) → Holocron/MUI
docs-site/                   Holocron Vite (Podman / pnpm docs:dev)
openspec/                    Spec store local (OPSX: propose → apply)
```

## Clean Architecture — capas

Los nombres en diagramas usan **roles humanitarios / Clean Architecture**, no el stack en el id del nodo.

```mermaid
flowchart TB
  subgraph presentation [Presentation]
    HumanitarianWeb[apps/web_HumanitarianWeb]
  end
  subgraph application [Application]
    HumanitarianApi[apps/api_HumanitarianApi]
  end
  subgraph domain [Domain_shared]
    SharedTypes[packages/shared]
  end
  subgraph infra_ts [Infrastructure_TypeScript]
    StellarInfra[packages/stellar]
    SdpClientFuture[packages/sdp-client_fase2]
  end
  subgraph infra_rust [Infrastructure_on_chain_Rust]
    DonationContract[contracts/donation-manager]
  end
  HumanitarianWeb --> SharedTypes
  HumanitarianApi --> SharedTypes
  HumanitarianWeb -->|"fase1: firmas / G-address"| StellarInfra
  HumanitarianApi -.->|"fase2: secrets / proxy"| SdpClientFuture
  StellarInfra -->|"invokeHostFunction"| DonationContract
```

| Capa | Path | Qué ocurre |
| --- | --- | --- |
| Presentation | `apps/web` | Humanitarian Web (tema MUI en grises). Billetera embebida (Cavos) firma en el cliente. |
| Application | `apps/api` | Adaptadores HTTP Nest. **Fase 1:** opcional. **Fase 2:** guarda secretos SDP y proxea desembolsos. |
| Domain (shared) | `packages/shared` | Tipos/contratos livianos entre web y API. |
| Infrastructure TS | `packages/stellar` | Horizon/RPC, armado de txs, `contract.Client`. Use-cases Nest **no** importan el SDK directo. |
| Infrastructure on-chain | `contracts/*` | Rust `#![no_std]`, target `wasm32v1-none`, build con `stellar contract build`. |

### Middleware / API (responsabilidades)

- **Hoy (fase 1):** el camino crítico del raise on-chain **no** exige Nest.
- **Fase 2 (issues de equipo):** Nest actúa como *middleware de borde* — auth de servicio, API keys, rate-limit, y proxy a SDP. La API key de *Financial Controller* del SDP **nunca** va al browser; ver issue de equipo (no documentar secretos aquí).

### TypeScript vs Rust

- **TypeScript:** orquestación off-chain, UI, clientes HTTP, SDK Stellar.
- **Rust (Soroban):** reglas on-chain del raise / transparency (crate actual aún plantilla `hello`).

## Business Brain

Documentación de negocio bajo `business/` (Holocron `docs.json`):

- Perfil + JTBD: `business/01-problema-hipotesis/03-perfil-expectativas-cliente.md`, `04-jtbd-desembolsos-stellar.md`
- Lienzo BMC: `business/02-solucion-validacion/01-lienzo-bmc.md`
- Capas: `business/02-solucion-validacion/02-arquitectura-capas-monorepo.md`
- Hub Holocron: `business/index.md` (tab **Modelo de Negocio** en `docs.json`); home `/` → How-to empezar

## OpenSpec / OPSX (equipo)

Este repo es un **root OpenSpec local** (`openspec/`). Comandos Cursor: `.cursor/commands/opsx-*.md`. Skills: `.agents/skills/openspec-*`.

```bash
openspec list
openspec status --change "<change-id>"
# Tras revisar artifacts: /opsx-apply (Cursor) o /opsx:apply (Claude)
```

## Instalación

```bash
pnpm install --frozen-lockfile
pnpm build
```

## Scripts

| Comando | Uso |
| --- | --- |
| `pnpm dev` | Paquetes + web (`3000`) + API (`3001`) |
| `pnpm dev:web` | Solo Humanitarian Web |
| `pnpm build` | Apps + paquetes TS |
| `pnpm contracts:build` | WASM vía Stellar CLI |

## Contratos

`contracts/donation-manager` es plantilla oficial (`hello`). `DonationManager` real = issue de equipo.
