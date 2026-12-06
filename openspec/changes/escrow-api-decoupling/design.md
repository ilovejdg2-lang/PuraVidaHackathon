## Diseño

- `EscrowModule` (nuevo): `v1/escrow/{deploy,fund,send-transaction}` reutilizando el
  provider `TrustlessWork` de custody (exportado).
- `DonationsService`: añade `preview`/`prepare`/`submit` usando
  `IdentityDatabase.transaction` + `SupabaseSession` + `TrustlessWork.prepareFund/relay`.
- Web: `/api/escrow/*` pasan a ser proxies vía `src/escrow/proxy.ts` (guard de origen
  + forward a `NEXT_PUBLIC_API_URL`). Se eliminan `campaign-donation.ts`, `validation.ts`,
  `server.ts`; componentes usan `@humanitarian-platform/shared`.
- Respuestas y códigos HTTP previos conservados.
