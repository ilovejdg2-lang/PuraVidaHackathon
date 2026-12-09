# Humanitarian Platform

Monorepo de la **Humanitarian Platform** (PuraVida / Stellar Hackathon 2026): presentación, API, paquetes compartidos e infraestructura on-chain, más contratos Soroban.

Esta entrega deja **tokens grayscale SSOT** (`design/tokens.json` → Holocron + MUI + Pele), layout Holocron full-width, Diátaxis (How-to / Desarrollo / API Reference / Modelo de Negocio), el primer OpenSpec para `/opsx-apply`, y un **backend desacoplamiento del frontend** (la lógica de DB/escrow vive en el API, no en web).

## Arranque rápido

```bash
pnpm bootstrap          # host path (Windows OK): install, build, typecheck, tests; migrate si hay DATABASE_URL
pnpm bootstrap:start    # además levanta web :3000 + api :3001 y espera /v1/health
```

Con Podman rootless (Linux/WSL): `make bootstrap`. Sin Make en Windows: usá `pnpm bootstrap`.

Despliegue: [docs/how-to/deployment.md](docs/how-to/deployment.md) — Vercel (web) + Render (API) + Neon (Postgres). Auth.js GitHub/Google; `AUTH_SECRET` compartido.

## Requisitos previos

Local development y despliegue:

- Node.js `24.9.0` (ver `.nvmrc`)
- pnpm `11.1.2`
- Rust stable + target `wasm32v1-none` (solo contratos / `make bootstrap` Podman)
- **Stellar CLI `30.0.1`** local (opcional para contratos)
- **Neon CLI `neonctl`** (opcional; branching)
- OpenSpec CLI `≥ 1.10` (`openspec`) para propose/apply en este repo
- Podman rootless (dogfood `make bootstrap`; no obligatorio si usás `pnpm bootstrap`)
- GitHub CLI (`gh`) para PRs

Herramientas de despliegue y versiones actuales en `infra/README.md`.

## Estructura (nombres de producto)

```text
apps/web                     Presentación — Humanitarian Web (UI pura, capa 0)
apps/proxy                   Capa 1 — Proxy/forward delgado hacia el API (route handlers server-side /api/*)
apps/api                     Adaptador HTTP / Application API (dueño de datos y escrow)
packages/shared              Tipos compartidos (dominio liviano) + helpers Trustless Work
packages/stellar             Infraestructura Stellar (SDK) — no importar desde use-cases
packages/config              Tooling TS/ESLint
contracts/donation-manager   Contrato on-chain (Rust / Soroban)
infra/                      Provisionamiento: Vercel, Render, Neon, Auth.js, GCP
business/                    Business Brain + BMC + JTBD (Holocron)
tokens/                      Design tokens SSOT (grayscale) → Holocron/MUI
docs-site/                   Holocron Vite (Podman / pnpm docs:dev)
openspec/                    Spec store local (OPSX: propose → apply)
```

## Capa Proxy (apps/proxy)

`apps/proxy` es la **capa 1** del monorepo: un paquete Next propio con route handlers server-side (`/api/escrow/{deploy,fund,submit}`) que hacen **forward** a Nest (`apps/api`). La UI (`apps/web`) llama al proxy vía `NEXT_PUBLIC_PROXY_URL`; el proxy reenvía a `<. No tiene lógica de negocio ni acceso directo a DB / Stellar / Trustless Work.

- Cómo ejecutarlo en local: [docs/how-to/proxy/run](docs/how-to/proxy/run).
- Despliegue (same-origin): [docs/how-to/proxy/deploy](docs/how-to/proxy/deploy).
- Spec viva: `openspec/specs/architecture/spec.md`; change `openspec/changes/architecture-clean-split-gateway/`.

> **Exigencia:** proxy y web **deben compartir origen** (reverse proxy `/api/*` → proxy) para que la cookie httpOnly de sesión y el guard de origen funcionen.

## Clean Architecture — capas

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
  end
  subgraph infra_rust [Infrastructure_on_chain_Rust]
    DonationContract[contracts/donation-manager]
  end
  subgraph infra_prov [Infrastructure_provisioning]
    Infra[infra/]
  end
  HumanitarianWeb --> SharedTypes
  HumanitarianApi --> SharedTypes
  HumanitarianWeb -->|"proxy HTTP /v1"| HumanitarianApi
  HumanitarianApi -->|"puertos (adapters)"| StellarInfra
  StellarInfra -->|"invokeHostFunction"| DonationContract
  Infra -.->|"Vercel/Render/Neon/GCP"| HumanitarianWeb
  Infra -.->|"Render/Neon"| HumanitarianApi
```

| Capa | Path | Qué ocurre |
| --- | --- | --- |
| Presentation | `apps/web` | Humanitarian Web (MUI). Billetera Cavos firma en el cliente. **Sin lógica de DB**: solo llama al API (`/v1/*`; `/api/escrow/*` son proxies). |
| Application | `apps/api` | Nest. **Dueño de datos/escrow**. Acceso a datos vía **puertos/adapters** (`apps/api/src/*/repository.ts` + `postgres.repository.ts`). |
| Domain (shared) | `packages/shared` | Tipos/contratos livianos + helpers de Trustless Work (`trustless-work.ts`). |
| Infrastructure TS | `packages/stellar` | Horizon/RPC, armado de txs, `contract.Client`. Use-cases Nest **no** importan el SDK directo. |
| Infrastructure on-chain | `contracts/*` | Rust `#![no_std]`, target `wasm32v1-none`, build con `stellar contract build`. |
| Infrastructure provisioning | `infra/` | Config de Vercel/Render/Neon/Auth.js/GCP + templates de secretos (ver `infra/README.md`). |

### Middleware / API (responsabilidades)

- **Datos y escrow:** `apps/api` ejecuta todo el SQL (`resq.*`), escrow Trustless Work y verificación Stellar. Web no toca `pg`.
- **Más (issues de equipo):** auth de servicio, API keys, rate-limit, y proxy a SDP. La API key de *Financial Controller* del SDP **nunca** va al browser.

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

- How-to: `docs/how-to/materials/` (hub, dogfood, etiquetas, migraciones)
- API: `api/materials.md`
- OpenSpec: `openspec/changes/material-tracking-chat-geo` · spec `openspec/specs/material-tracking/`
- Evidencia local: `.agents/evidence/material-tracking-20261205/` (gitignored si aplica)

Códigos públicos: aporte `PV-…`, paquete/etiqueta `PK-…`. Correo por zona = `mail_outbox` sandbox (sin SMTP). GPS en vivo fuera de alcance.

## Base de datos (Neon / Postgres)

La API conecta a Postgres vía `DATABASE_URL` (`packages/shared/src/postgres.ts`). Puede apuntar a la DB alojada en Supabase o a **Neon**. El auth sigue en Supabase (temporal) y requiere `SUPABASE_URL`.

- Cómo preparar Neon y aplicar migraciones: [docs/how-to/database/neon-postgres](docs/how-to/database/neon-postgres).
- Migraciones en `supabase/migrations/*.sql`; aplicar con `node apps/api/scripts/apply-neon-migrations.mjs`.
- Templates de env: `infra/neon/.env.example`.

## Flujo de trabajo Git (GitFlow-lite + trunk-based)

- Ramas longevas: `main` (release) y `dev` (trunk de integración). Todo el trabajo llega a `dev` vía PRs; nunca commitear directo.
- **Defecto obligatorio:** branch desde `dev` → abrir **draft PR en blanco** de inmediato → commitear ahí → CI corre desde el inicio → ready-to-review → merge a `dev`.
- Detalle: [docs/engineering/git-workflow](docs/engineering/git-workflow).

## Despliegue

Topología objetivo: **Vercel (frontend Next.js)** + **Render (API NestJS)** + **Neon (DB)** + **Auth.js**. Detalle en [docs/how-to/deployment.md](docs/how-to/deployment.md); config en `infra/`.

| Capa | Plataforma | Config |
| --- | --- | --- |
| Frontend | Vercel | `infra/vercel/` (previews por PR) |
| Proxy | Vercel | mismo origen que el frontend; ver `docs/how-to/proxy/deploy` |
| Backend | Render | `infra/render/render.yaml` |
| DB | Neon | `infra/neon/` |
| Auth | Auth.js v5 | `infra/auth/` (`AUTH_SECRET` compartido) |
| OAuth Google | GCP | `infra/gcp/` (pendiente) |

## Auth / OAuth

- **Auth.js v5** vive en la app Next; el API verifica el JWT (`AUTH_SECRET` compartido).
- **GitHub OAuth** y **Google OAuth** pueden coexistir (identidades separadas; sin fusión por email).
- Google requiere un proyecto GCP (gratuito) y **redirect URIs exactas** (sin comodines). Ver `infra/gcp/README.md`.

## Build & caché

- `node_modules` se comparte entre worktrees vía caché XDG (`worktree-symlink-pnpm-build.sh`).
- **Outputs de build (`.next`, `dist`) quedan locales** — no se symlinkean (motivo: resolución ESM de módulos no hoisted). Ver `docs/journal/findings/2026-12-05.md`.

## Stellar / testnet local

- CLI local instalado (`stellar 25.1.0`). El contenedor Rust (`make contracts-test/build`) instala `stellar-cli 30.0.1` en caché.
- Testnet local: `make stellar-up` (Podman rootless + `stellar/quickstart`, `:8000`). Alternativa CLI `stellar container start` (asume Docker). Ver `docs/how-to/stellar/local-network.md`.

## Documentación de hallazgos

- `docs/journal/findings/2026-12-05.md` — decisiones, causas raíz y correcciones.
- `docs/engineering/adapters.md` — patrón port/adapter e inventario de contextos.
- `docs/engineering/testing.md` — cobertura Vitest: servicios + controladores HTTP (supertest) + `packages/shared`.

## OpenSpec / OPSX (equipo)

Este repo es un **root OpenSpec local** (`openspec/`). Comandos Cursor: `.cursor/commands/opsx-*.md`. Skills: `.agents/skills/openspec-*`.

**Convención: living specs.** La fuente de verdad está en `openspec/specs/`
(especificaciones vivas, editadas directamente). Los **changes** son artefactos de
proceso (proposal/design/tasks) con `skip_specs: true`; **no** se foldea a archive.
Validar con `openspec validate --all`.

```bash
openspec list
openspec status --change "<change-id>"
# Tras revisar artifacts: /opsx-apply (Cursor) o /opsx:apply (Claude)
```

## Instalación y dogfood local

```bash
make bootstrap    # doctor → install → tokens → shared/stellar → web/api → contracts → stellar-up → dev
```

O manual:

```bash
pnpm install --frozen-lockfile
pnpm build
```

## Scripts

| Comando | Uso |
| --- | --- |
| `make bootstrap` | Bootstrap completo Podman rootless (web + api + contracts + Stellar local) |
| `make verify` | Build de capas + tests de contracts (sin server) |
| `make stellar-up/down/status` | Testnet local (Quickstart) |
| `make contracts-test/build` | `cargo test` / `stellar contract build` |
| `pnpm dev` | Paquetes + web (`3000`) + API (`3001`) |
| `pnpm dev:web` | Solo Humanitarian Web |
| `pnpm build` | Apps + paquetes TS |
| `pnpm --filter @humanitarian-platform/api test` | Suite Vitest unit del API (ver [docs/engineering/testing.md](docs/engineering/testing.md)) |

## Contratos

`contracts/donation-manager` es plantilla oficial (`hello`). `DonationManager` real = issue de equipo. Testing según [contract-testing](docs/how-to/stellar/contract-testing) (unit → mocking/auth/events → integration → técnicas pesadas).

**Comando (scripts):** `make contracts-test` (alias `cargo test --workspace`). El suite de contracts incluye unit tests de `hello` y un test de referencia con snapshot (`test_snapshots/reference/hello_snapshot.1.json`) que congela el comportamiento on-chain. Detalles en [engineering/local-contract-testing](docs/engineering/local-contract-testing.md).
