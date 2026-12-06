# Evidencia — api-controller-tests

Worktree: `.agents/worktrees/api-controller-tests` · rama `api-controller-tests` (base `15dac7e`).
Rol: implementer (opencode). Fecha: 2026-12-05.

## Contrato ejecutado

Tests de controladores/HTTP (supertest + Nest testing) para los endpoints `v1`
de `donations`, `escrow`, `custody`, `materials`, `transparency`, `identity`,
mockeando `SupabaseSession` y los services; validando códigos y esquemas de
respuesta; cubriendo 401/400/409/503 según corresponde. Alcance `apps/api/test/**`.
No se tocó la implementación (`apps/api/src`), `apps/web`, `contracts` ni la
lógica de services.

## Archivos añadidos / modificados

| Archivo | Cambio |
| --- | --- |
| `apps/api/test/controller-test-helpers.ts` | (nuevo) factory de `SupabaseSession` mock (`ok`/`unavailable`), constantes (user, dirección `G…`, contract `C…`, XDR base64, hash). |
| `apps/api/test/donations.controller.spec.ts` | (nuevo) suite HTTP DonationsController. |
| `apps/api/test/escrow.controller.spec.ts` | (nuevo) suite HTTP EscrowController. |
| `apps/api/test/custody.controller.spec.ts` | (nuevo) suite HTTP CustodyController. |
| `apps/api/test/materials.controller.spec.ts` | (nuevo) suite HTTP MaterialsController. |
| `apps/api/test/transparency.controller.spec.ts` | (nuevo) suite HTTP TransparencyController. |
| `apps/api/test/identity.controller.spec.ts` | (nuevo) suite HTTP IdentityController. |
| `docs/engineering/testing.md` | (nuevo) documentación de cobertura de controladores/endpoints. |
| `README.md` | referencia a `docs/engineering/testing.md`. |

## Cobertura por controlador

- **DonationsController**: balance, history (+cursor), receipt, preview,
  prepare (idempotency-key), submit (202), contributions (202 pendiente / 200
  confirmada).
- **EscrowController**: deploy (201, 400, 409), fund, send-transaction.
- **CustodyController**: deploy/prepare(submit/reconcile, balances, evidences,
  evidences/upload (content-type), releases, review, approval/prepare+submit,
  prepare/submit/reconcile.
- **MaterialsController**: needs/material-points/codes públicos; pledges
  (create/list/mine/cancel/in-transit/receive/reject), points, contributions
  (create/list/detail/packages/in-transit/cancel), packages/receive,
  distributions, chat (GET/POST).
- **TransparencyController**: overview, movements (?page), disbursements
  (list/create/status/confirm), evidences público + create.
- **IdentityController**: me, profile, geo-prefs, organizations, suppliers,
  demo-organization, admin/changes, wallets/challenges, wallets/verify,
  organizations/:id/designation.

## Códigos de error cubiertos

- **400**: validación zod (body/param/query/header inválidos, IDs no uuid,
  XDR corto, content-type no soportado, enums inválidos).
- **401**: sin Authorization / token malformado (mock de `SupabaseSession`).
- **409**: conflictos de dominio (escrow ya existente).
- **503**: Supabase no disponible (`SessionMode 'unavailable'`).

## Verificación (gates)

| Gate | Comando | Resultado |
| --- | --- | --- |
| Tests API | `pnpm --filter @humanitarian-platform/api test` | ✅ 147 tests / 13 files pass |
| Typecheck | `pnpm --filter @humanitarian-platform/api typecheck` | ✅ sin errores |

Salida de `pnpm test`:

```
 Test Files  13 passed (13)
      Tests  147 passed (147)
```

## Alcance / fuera de alcance

- ✅ Dentro: `apps/api/test/**`, `docs/engineering/testing.md`, `README.md`.
- ✅ No se modificó `apps/api/src` (implementación intacta).
- ✅ No se modificó `apps/web`, `contracts`, ni la lógica de services.
