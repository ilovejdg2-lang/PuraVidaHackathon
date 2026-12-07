---
rendering: static
title: Conceptos clave — arquitectura
description: Dónde vive cada capa del monorepo y cómo se conectan web, API y contratos.
---

# Conceptos clave — arquitectura

| Capa | Carpeta | Rol |
| --- | --- | --- |
| 0 · Client (navegador) | `apps/web` (UI) | Solo browser: pantallas, tema MUI, firma **Cavos** embebida. Sin secretos, sin acceso externo directo. |
| 1 · Servidor de la web (Next) | `apps/web` (route handlers `/api/*`) | Auth/session, guard de origen, `forward` a Nest. Sin negocio. No es un segundo backend. |
| 2 · Application | `apps/api` | Nest — casos de uso + dominio (custodia, escrow, transparencia, identidad); dueño de secretos. |
| 3 · Infraestructura | `packages/stellar` · adapters · `contracts/*` | Adapters externos (Postgres/Neon, Trustless Work, Stellar) + contratos Soroban. |
| Tokens de diseño | `design/tokens.json` | SSOT de paleta → Holocron, MUI y diagramas |

Más narrativa de producto: [Arquitectura de capas](../../business/02-solucion-validacion/18-arquitectura-capas-monorepo). Decisión formal: [especificación viva de arquitectura](../../openspec/specs/architecture/spec.md).

## Passphrase en Stellar

Cada red tiene un passphrase público (en local: `Standalone Network ; February 2017`). La fecha en el texto es **convención de nombre**, no caducidad. [Explicación en el how-to](../../docs/how-to/stellar/local-network#por-qué-el-passphrase-lleva-february-2017).

```mermaid
flowchart LR
  subgraph client [Capa 0 · Navegador]
    Web[apps/web UI]
  end
  subgraph gateway [Capa 1 · Servidor de la web (Next)]
    NextSrv[route handlers api/*]
  end
  subgraph app2 [Capa 2 · Application]
    Api[apps/api Nest]
  end
  subgraph infra [Capa 3 · Infraestructura]
    Adapters[adapters externos + contracts]
  end
  Web -->|solo HTTPS| NextSrv
  NextSrv -->|forward| Api
  Api -->|ports| Adapters
```