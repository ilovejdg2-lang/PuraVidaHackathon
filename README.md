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

Documentación de negocio bajo `business/` (Holocron tab **Modelo de Negocio**):

- Hub: `business/index.md` — cuatro **Espacios** navegables (01–04)
- `01-problema-hipotesis/` · `02-solucion-validacion/` · `03-ejecucion/` · `04-aceleracion/`
- Home Holocron `/` → How-to empezar

## Donativos materiales

Corte de bienes (Nest + Supabase, sin Stellar en el camino):

- How-to: `how-to/materials/` (hub, dogfood, etiquetas, migraciones)
- API: `api/materials.md`
- OpenSpec: `openspec/changes/material-tracking-chat-geo` · spec `openspec/specs/material-tracking/`
- Evidencia local: `.agents/evidence/material-tracking-20261205/` (gitignored si aplica)

Códigos públicos: aporte `PV-…`, paquete/etiqueta `PK-…`. Correo por zona = `mail_outbox` sandbox (sin SMTP). GPS en vivo fuera de alcance.

## Base de datos (Neon / Postgres)

La API conecta a Postgres vía `DATABASE_URL` (`packages/shared/src/postgres.ts`). Puede apuntar a la DB alojada en Supabase o a **Neon**. El auth sigue en Supabase y requiere `SUPABASE_URL`.

- Cómo preparar Neon y aplicar migraciones: [how-to/database/neon-postgres](how-to/database/neon-postgres).
- Migraciones en `supabase/migrations/*.sql`; aplicar con `node apps/api/scripts/apply-neon-migrations.mjs`.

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
