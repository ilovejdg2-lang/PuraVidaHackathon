---
rendering: static
title: Arquitectura de capas — monorepo
description: Por qué apps/web, apps/api y contracts/ son carpetas distintas (UI, middleware TS, Rust/Soroban).
status: draft
skill: business-brain
phase: 2
focus: architecture
---

# Arquitectura de capas — monorepo

Para alinear con negocio e ingeniería: **dónde está la UI, el middleware TypeScript y el código on-chain**, y por qué están en carpetas distintas. La decisión formal está en el [ADR 0001](../../docs/engineering/docs/engineering/adr/0001-clean-architecture-layers-cavos-minimal.md).

## Mapa rápido

| Rol | Path | Lenguaje | Qué es |
| --- | --- | --- | --- |
| **UI web** | `apps/web` | TypeScript (Next) | Humanitarian Web: pantallas, tema MUI, **Cavos embebido** (firma en el browser). |
| **Middleware TS** | `apps/api` | TypeScript (Nest) | Borde HTTP: auth de servicio, rate-limit, proxy SDP y secretos (**fase 2**). No es el backend Soroban. |
| **Backend on-chain** | `contracts/*` | **Rust** (Soroban WASM) | Reglas del raise / transparencia en el ledger Stellar. |

Complemento (paquete, no app): `packages/stellar` — SDK / Horizon / RPC hacia el contrato.

## ¿Por qué `contracts/` no va dentro de `apps/`?

`apps/` agrupa **procesos desplegables off-chain** (web en un host, API Nest en un host). Un crate Soroban es **infraestructura on-chain**: se compila a WASM y vive en el ledger, no como servicio Node.

Meterlo en `apps/contracts` mezclaría:

- runtime de producto (UI / HTTP) con
- código que se despliega al ledger,

y rompería el corte Clean Architecture: Presentation / Application vs Infrastructure on-chain.

Por eso el monorepo deja `contracts/` como **hermano** de `apps/` y `packages/` (igual que en el README raíz).

## Flujo fase 1 (raise) vs fase 2 (desembolsos)

```text
Fase 1 — raise on-chain (Nest opcional):
  Usuario → apps/web (+ Cavos firma)
         → packages/stellar
         → contracts/donation-manager (Rust / Soroban)

Fase 2 — desembolsos SDP:
  apps/api (Nest) guarda secretos / proxy SDP
  → la API key del Financial Controller NUNCA va al browser
```

**Cavos** no es Rust ni Nest: firma en `apps/web`.  
**Soroban** no es `apps/api`: es `contracts/*`.
