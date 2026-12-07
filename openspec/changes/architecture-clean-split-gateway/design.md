## Diseño

### Arquitectura objetivo (hexagonal — Ports & Adapters)

```
                ┌───────────────────────────────┐
                │ CAPA 0 · CLIENT (navegador)    │  apps/web (UI pura)
                │  componente, páginas, hooks     │  sin secretos, sin acceso externo
                └───────────────┬───────────────┘
                                │ HTTPS (único puerto de entrada)
                ┌───────────────▼───────────────┐
                │ CAPA 1 · BFF (server)          │  auth (session), guard de origen,
                │  route handlers /api/*          │  forward a Nest. Sin negocio.
                └───────────────┬───────────────┘
                                │ forward
                ┌───────────────▼───────────────┐
                │ CAPA 2 · APPLICATION (NestJS)  │  casos de uso + dominio (custodia,
                │  dueño de secretos              │  escrow, transparencia, identidad)
                └───────────────┬───────────────┘
                                │ ports (outbound)
        ┌───────────────┬───────▼───────┬───────────────┐
        │ Adapter pg/Neon│ Adapter TW    │ Adapter Stellar│ contracts/ (Soroban)
        └───────────────┘ └──────────────┘ └──────────────┘
```

> **Nota de naming:** la capa 1 es un **BFF (Backend for Frontend)**, no un API
> Gateway: hay un solo backend (Nest) y un solo cliente (web). Un API Gateway
> aplicaría con múltiples backends o tipos de cliente; no es el caso.

### Invariantes

1. El navegador **solo** se comunica con el gateway; nunca directo a Nest ni a
   servicios externos.
2. El gateway es un módulo **separado** de la UI (no convive con componentes).
3. `apps/web` client MUST NOT leer secretos (`TRUSTLESS_WORK_API_KEY`, DB,
   service-role) ni importar `@stellar/*`/`@humanitarian-platform/stellar`.
4. Un solo camino browser→Nest (todo pasa por el gateway).
5. El negocio vive solo en `apps/api`; el gateway no reimplementa reglas.

### Mapeo actual → objetivo

| Hoy | Objetivo |
| --- | --- |
| `apps/web/app/api/escrow/*`, `src/escrow/proxy.ts`, `src/escrow/guard.ts` | capa 1 (BFF) |
| `apiBase()` → `NEXT_PUBLIC_API_URL` en componentes client (campañas, transparencia, materials, `EscrowProduction`) | pasar por el gateway; browser solo ve la URL del BFF |
| `apps/api` (Nest) | sin cambios (dominio) |
| `packages/shared`, `packages/stellar`, `contracts/*` | sin cambios |

### Puertos existentes (ya hexagonales en Nest)

- `STORAGE_PORT` (Symbol) → adapter `SupabaseStorage`.
- `CustodyService` inyecta `TrustlessWork`, `StoragePort`, `IdentityDatabase`.

### Puertos por definir (lado driving)

- `IBffClient` / `GatewayPort`: contrato que la UI consume; implementado por el gateway.
- El gateway depende de un puerto hacia Nest (`INestGateway`) y de auth/session.
