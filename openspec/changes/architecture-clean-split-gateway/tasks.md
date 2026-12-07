## 1. Definir el límite de capas

- [ ] 1.1 Crear el módulo de servidor/gateway explícito (p. ej. `apps/web/src/server/gateway/`)
      y mover `src/escrow/proxy.ts`, `src/escrow/guard.ts` y
      `app/api/escrow/*` allí.
- [ ] 1.2 Definir puertos (interfaces) del gateway: `GatewayPort` (hacia la UI)
      y `INestGateway` (hacia Nest).

## 2. Unificar el tráfico browser→backend

- [ ] 2.1 Eliminar llamadas directas a `NEXT_PUBLIC_API_URL` desde componentes
      client (campañas, transparencia, materials, `EscrowProduction`, `cuenta`).
- [ ] 2.2 Rerutear esas llamadas por el gateway (`/api/v1/*` o el prefijo del Proxy).
- [ ] 2.3 Asegurar que `apiBase()` solo se use server-side (gateway), no en client.

## 3. Endurecer invariantes de seguridad

- [ ] 3.1 Verificar que ningún módulo `"use client"` referencie
      `TRUSTLESS_WORK_API_KEY` ni `process.env.API_URL`.
- [ ] 3.2 Verificar que `apps/web` client no importe `@stellar/*` ni
      `@humanitarian-platform/stellar` ni haga fetch a Trustless Work/Horizon.
- [ ] 3.3 Implementar mitigación CSRF para operaciones mutantes autenticadas por
      cookie: `SameSite` + verificación de origen en el Proxy (o token anti-CSRF).

## 4. Verificación

- [ ] 4.1 `pnpm --filter @humanitarian-platform/web typecheck` verde.
- [ ] 4.2 `pnpm --filter @humanitarian-platform/web test` verde.
- [ ] 4.3 `pnpm --filter @humanitarian-platform/api build` verde.
- [ ] 4.4 CI verde en el PR.
- [ ] 4.5 Actualizar el ADR (0002) y `docs/how-to` con el nuevo split.
