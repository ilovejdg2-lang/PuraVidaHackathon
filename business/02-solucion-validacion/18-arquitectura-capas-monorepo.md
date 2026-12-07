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

Para alinear con negocio e ingeniería: **dónde está la UI, el middleware TypeScript y el código on-chain**, y por qué están en carpetas distintas. La decisión formal está en la [especificación viva de arquitectura](../../openspec/specs/architecture/spec.md).

## Mapa rápido

| Rol | Path | Lenguaje | Qué es |
| --- | --- | --- | --- |
| **Cliente (capa 0)** | `apps/web` (runtime navegador) | TypeScript (Next) | Solo navegador: pantallas, tema MUI, **Cavos embebido** (firma en el browser). Sin secretos ni acceso externo directo. |
| **Proxy (capa 1)** | `apps/web` (runtime servidor Next) | TypeScript (Next server) | Auth/session, guard de origen, forward a Nest. Sin negocio. No es un segundo backend. |
| **Backend (capa 2)** | `apps/api` | TypeScript (Nest) | API con casos de uso + dominio: custodia, escrow, transparencia, identidad. Dueño de secretos. |
| **Contratos (capa 3)** | `contracts/*` | Rust (Soroban WASM) | Smart contracts on-chain en el ledger Stellar; se invocan por transacción. |

> **Cliente y Proxy no son carpetas aparte:** comparten `apps/web`; son dos
> runtimes del mismo deployable (navegador vs servidor Next). Los servicios
> externos (Postgres/Neon, Trustless Work, Stellar/Horizon) son **adapters** que
> usan las capas 2 y 3, no capas.

Complemento (paquete, no app): `packages/stellar` — SDK / Horizon / RPC hacia el contrato.

## ¿Por qué `contracts/` no va dentro de `apps/`?

`apps/` agrupa **procesos desplegables off-chain** (web en un host, API Nest en un host). Un crate Soroban es **infraestructura on-chain**: se compila a WASM y vive en el ledger, no como servicio Node.

Meterlo en `apps/contracts` mezclaría:

- runtime de producto (UI / HTTP) con
- código que se despliega al ledger,

y rompería el corte Clean Architecture: Presentation / Application vs Infrastructure on-chain.

Por eso el monorepo deja `contracts/` como **hermano** de `apps/` y `packages/` (igual que en el README raíz).

## Flujo (un solo límite browser→backend)

```text
Navegador (capa 0) → Proxy (capa 1) → Nest (capa 2) → Infra (capa 3)

  Usuario → apps/web UI (+ Cavos firma)
         → server/route handlers (gateway)
         → apps/api (Nest: dominio + secretos)
         → packages/stellar · adapters · contracts/*
```

La API key del Financial Controller y `TRUSTLESS_WORK_API_KEY` **nunca** llegan al navegador; solo viven en capas 1–3.

**Cavos** no es Rust ni Nest: firma en `apps/web`.  
**Soroban** no es `apps/api`: es `contracts/*`.
