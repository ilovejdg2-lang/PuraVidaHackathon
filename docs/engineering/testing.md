# Pruebas del API (Vitest)

La API NestJS se prueba con **Vitest** (`apps/api`). El suite es puramente
unitario: nada de red real, Postgres, Stellar, Trustless Work ni Supabase. Cada
servicio se instancia con colaboradores mockeados (base de datos, `IdentityService`,
`TrustlessWork`, paquetes `@humanitarian-platform/stellar` / `shared`).

## Comandos

```bash
# Correr todas las pruebas del API
pnpm --filter @humanitarian-platform/api test

# Watch mode
pnpm --filter @humanitarian-platform/api test:watch

# Cobertura (v8)
pnpm --filter @humanitarian-platform/api test:cov

# Typecheck del API (parte del gate)
pnpm --filter @humanitarian-platform/api typecheck
```

## Cobertura por servicio

Cada servicio de `apps/api/src` tiene su suite `*.spec.ts` colocado junto al
código. Los tests siguen la convención Given/When/Then en la descripción.

| Servicio / contexto | Archivo de tests | Qué cubre |
| --- | --- | --- |
| `donations/service.ts` | `donations/donations.spec.ts` | preview, prepare (idempotencia, saldo, XDR), submit (firma, concurrencia `23505`, re-relay), balance, history (paginación), receipt, reconcile/verify (confirmed / failed / unmatched) |
| `escrow/service.ts` | `escrow/escrow.spec.ts` | deploy (payload válido, ya existe, roles inválidos), fund (válido, monto inválido), sendTransaction |
| `custody/service.ts` | `custody/custody.spec.ts` | prepareDeploy (sin wallet designada, idempotente, feliz), submitDeploy (firma inválida, reconciliación a ready), balances, request (saldo/beneficiario), prepareApproval (self-approval, feliz), review, uploadEvidence (archivo inválido), prepare/submit/reconcile de liberación |
| `materials/service.ts` + `tracking.service.ts` | `materials/materials.service.spec.ts` | listPublicNeeds, createPledge (sobre-compromiso, campaña inactiva, idempotente, feliz), cancelPending, receive, rejectRemainder, lookupCode, createContribution (puntos, campaña) |
| `transparency/service.ts` | `transparency/transparency.service.spec.ts` | getTransparency, createDisbursement (custodia, escrow), transition/confirmDisbursement, createEvidence, markSyncError |
| `identity/service.ts` | `identity/identity.service.spec.ts` | updateProfileContact, updateGeoPrefs (migración), administer, challenge, verify, designatedWallet, designateOwnWallet |
| `identity/policy.ts` | `identity/policy.spec.ts` | matriz de permisos `permits` |
| `identity/demo-organization` | `identity/demo-organization.spec.ts` | demo organization |
| `materials` ifá | `materials/materials.spec.ts` | helpers compartidos (disponibilidad, recepción parcial, códigos públicos, QR) |
| `transparency` helpers | `transparency/transparency.spec.ts` | métricas, transiciones, links de explorer |
| `campaigns` | `campaigns/campaigns.spec.ts` | campañas |

## Convenciones de mock

- **Base de datos**: se reemplaza `IdentityDatabase.transaction` por un `fn(db)`
  donde `db` es un objeto `{ query: vi.fn() }` que despacha por contenido SQL.
- **Stellar**: `@humanitarian-platform/stellar` se mockea con `vi.mock` +
  `vi.hoisted` (p. ej. `donationBalance`, `inspectDepositEnvelope`,
  `verifyPreparedTestnetTransaction`, `verifyCavosMessage`).
- **Trustless Work**: se instancia un `TrustlessWork` falso con
  `tw.state / balance / buildDeploy / buildRelease / buildApproval / submit /
  relay / transactionConfirmed / existsCampaign`.
- **Supabase / evidencias**: el `fetch` global se puede stubbear con
  `vi.stubGlobal('fetch', ...)` cuando el test lo requiere.
- Los helpers puros de `@humanitarian-platform/shared` (`formatMoney`,
  `parseMoney`, `fundPayload`, `deployPayload`, ...) se usan reales.

## Gate

- `pnpm test` (turbo) corre toda la suite del API. El gate de CI exige:
  - `pnpm --filter @humanitarian-platform/api test` verde.
  - `pnpm --filter @humanitarian-platform/api typecheck` verde.
  - `pnpm --filter @humanitarian-platform/api lint` verde.
