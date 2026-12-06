## 1. Servidor

- [x] 1.1 Crear módulo `Escrow` (deploy/fund/send-transaction) reutilizando `TrustlessWork`.
- [x] 1.2 Añadir `preview`/`prepare`/`submit` a `DonationsService`.
- [x] 1.3 Registrar módulos y providers (`EscrowModule`, `CustodyModule` export).

## 2. Web

- [x] 2.1 Reescribir rutas `/api/escrow/*` como proxies delgados.
- [x] 2.2 Eliminar `campaign-donation.ts`/`validation.ts`/`server.ts`; actualizar componentes a `shared`.
- [x] 2.3 Quitar deps `pg`/`@humanitarian-platform/stellar` de `apps/web`.

## 3. Verificación

- [x] 3.1 Typecheck de API y web verdes.
- [x] 3.2 Tests de escrow verdes.
- [x] 3.3 Build de web verde.
