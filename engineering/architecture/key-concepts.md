---
title: Key concepts — arquitectura
description: Explanation — capas Clean Architecture (equivalente mental a product-guide key-concepts).
---

# Key concepts — arquitectura

| Concepto | Path | Rol |
| --- | --- | --- |
| Humanitarian Web | `apps/web` | UI + Cavos (firma en cliente) |
| Humanitarian API | `apps/api` | Middleware Nest (fase 2 SDP) |
| Contratos Soroban | `contracts/*` | Rust on-chain — **no** bajo `apps/` |
| Tokens SSOT | `tokens/tokens.json` | Grayscale → Holocron CSS + MUI + Pele |

Detalle: [Arquitectura de capas — monorepo](../../business/02-solucion-validacion/01-arquitectura-capas-monorepo). ADR: `docs/adr/0001-clean-architecture-layers-cavos-minimal.md`.

```mermaid
flowchart TB
  subgraph presentation [Presentation]
    Web[apps/web]
  end
  subgraph application [Application]
    Api[apps/api]
  end
  subgraph onchain [On_chain]
    Contracts[contracts]
  end
  Web -->|fase1 firmas| Contracts
  Api -.->|fase2 SDP| Api
```
