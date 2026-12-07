---
rendering: static
title: Conceptos clave — arquitectura
description: Dónde vive cada capa del monorepo y cómo se conectan web, API y contratos.
---

# Conceptos clave — arquitectura

| Capa | Carpeta | Rol |
| --- | --- | --- |
| 0 · Cliente | `apps/web` (runtime navegador) | Solo browser: pantallas, tema MUI, firma **Cavos** embebida. Sin secretos, sin acceso externo directo. |
| 1 · Proxy | `apps/web` (runtime servidor Next) | Auth/session, guard de origen, `forward` a Nest. Sin negocio. No es un segundo backend. |
| 2 · Backend | `apps/api` | Nest — API con casos de uso + dominio (custodia, escrow, transparencia, identidad); dueño de secretos. |
| 3 · Contratos (on-chain) | `contracts/*` | Smart contracts Soroban (WASM) en el ledger Stellar; se invocan por transacción. |

> **Cliente y Proxy no son carpetas aparte:** comparten `apps/web`; son dos
> runtimes del mismo deployable (navegador vs servidor Next). Los servicios
> externos (Postgres/Neon, Trustless Work, Stellar/Horizon) **no** son capas:
> son **adapters** que usan las capas 2 y 3.
| Tokens de diseño | `design/tokens.json` | SSOT de paleta → Holocron, MUI y diagramas |

Más narrativa de producto: [Arquitectura de capas](../../business/02-solucion-validacion/18-arquitectura-capas-monorepo). Decisión formal: [especificación viva de arquitectura](../../openspec/specs/architecture/spec.md).

## Passphrase en Stellar

Cada red tiene un passphrase público (en local: `Standalone Network ; February 2017`). La fecha en el texto es **convención de nombre**, no caducidad. [Explicación en el how-to](../../docs/how-to/stellar/local-network#por-qué-el-passphrase-lleva-february-2017).

```mermaid
flowchart LR
  subgraph client [Capa 0 · Navegador]
    Web[apps/web UI]
  end
  subgraph gateway [Capa 1 · Proxy]
    NextSrv[route handlers api/*]
  end
  subgraph app2 [Capa 2 · Backend]
    Api[apps/api Nest]
  end
  subgraph infra [Capa 3 · Contratos (on-chain)]
    Contracts[contracts Soroban]
  end
  Web -->|solo HTTPS| NextSrv
  NextSrv -->|forward| Api
  Api -->|ports| Contracts
```