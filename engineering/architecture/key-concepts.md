---
rendering: static
title: Conceptos clave — arquitectura
description: Dónde vive cada capa del monorepo y cómo se conectan web, API y contratos.
---

# Conceptos clave — arquitectura

| Pieza | Carpeta | Rol |
| --- | --- | --- |
| Humanitarian Web | `apps/web` | UI Next + Cavos (firma en el navegador) |
| Humanitarian API | `apps/api` | Nest — proxy SDP y secretos en **fase 2** |
| Contratos Soroban | `contracts/*` | Lógica on-chain en Rust — **no** bajo `apps/` |
| Tokens de diseño | `design/tokens.json` | Paleta en grises → Holocron, MUI y diagramas |

Más narrativa de producto: [Arquitectura de capas](../../business/02-solucion-validacion/18-arquitectura-capas-monorepo). Decisión formal: [ADR 0001](../../docs/engineering/docs/engineering/adr/0001-clean-architecture-layers-cavos-minimal.md).

## Passphrase en Stellar

Cada red tiene un passphrase público (en local: `Standalone Network ; February 2017`). La fecha en el texto es **convención de nombre**, no caducidad. [Explicación en el how-to](../../docs/how-to/stellar/local-network#por-qué-el-passphrase-lleva-february-2017).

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
  Web -->|fase 1 firmas| Contracts
  Api -.->|fase 2 SDP| Api
```