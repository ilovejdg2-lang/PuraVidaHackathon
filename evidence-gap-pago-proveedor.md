# Evidencia — Brecha #28: pago directo a proveedor aprobado (earmark + gate + registro)

**Rama:** `gap-pago-proveedor` (base `origin/dev` = `ba1ea50`)
**Fecha:** 2026-12-06

## Qué se implementó

Opción 1 del issue #28, sin cambiar el pago on-chain (el receptor del escrow
sigue siendo la billetera de custodia de la organización). Se agrega un
**earmark off-chain** que registra al proveedor aprobado como destinatario de la
solicitud de desembolso, manteniendo el gate existente de evidencia + aprobación.

### Alcance (límites respetados)
- NO se tocó el pago on-chain: `buildRelease` / `prepare` / `submit` siguen
  liberando hacia la billetera de custodia (receptor fijo del contrato).
- NO se tocaron materials/estados, auth (se usó el port `SessionSubject`), ni
  infra/CI.

## Cambios por archivo

| Archivo | Cambio |
| --- | --- |
| `supabase/migrations/202612060001_supplier_disbursements.sql` | Nuevas columnas `recipient_org_id` (FK a `organizations`) y `recipient_wallet` en `resq.campaign_disbursements`, con check de que ambas van juntas (earmark completo o ausente). Índice parcial. |
| `apps/api/src/custody/service.ts` | Helper `supplierRecipient` (org `kind='supplier'` + `status='verified'` + billetera designada en testnet). `request()` acepta `supplierOrgId` opcional y registra label/org/wallet del proveedor. `prepare()` re-valida el earmark de proveedor (org vigente + wallet sin cambios) o conserva la invariante `recipient_label === receiver` para cuenta general. |
| `apps/api/src/custody/controller.ts` | `supplierOrgId` opcional en el body de `POST /releases` y reenvío al servicio. |
| `apps/api/src/transparency/service.ts` | `listDisbursements` expone `recipientOrgId` y `recipientWallet`. |
| `apps/web/src/transparency/api.ts` | Tipo `Supplier` + `listSuppliers()`. Tipo `Disbursement` con `recipientOrgId`/`recipientWallet`. |
| `apps/web/app/organizacion/campanas/[id]/custodia/CustodyView.tsx` | Select de proveedor aprobado en el formulario de solicitud (opcional), envío de `supplierOrgId`, y visualización del earmark en la lista. |

## Modelo de seguridad / gate
- La solicitud solo la crea un operador de la organización responsable
  (`manageCampaign` vía `SessionSubject`).
- El proveedor debe ser `kind='supplier'`, `status='verified'` y tener billetera
  designada en testnet; si no, se rechaza en `request()`.
- El gate de aprobación es el existente en custody: evidencias (privadas),
  aprobación on-chain del verificador independiente (`prepareApproval`/
  `submitApproval`/`review`) y liberación por firmante separado (`prepare`/
  `submit`). En `prepare()` se re-verifica que el proveedor registrado siga
  aprobado y con la misma billetera; si cambió, se rechaza.
- Sin secretos en el cliente: el frontend solo envía `supplierOrgId`; la
  billetera del proveedor se resuelve server-side.

## Verificación
| Check | Estado |
| --- | --- |
| `pnpm typecheck` | ✅ verde (`EXIT=0`) |
| `pnpm lint` | ✅ verde (`EXIT=0`) |
| `pnpm build` | ✅ verde (web Next.js 16.5.0 + API Nest) |
| API tests (`pnpm test` en `apps/api`) | ✅ 243 passed / 19 files |
| Web tests (`pnpm test` en `apps/web`) | ✅ 28 passed / 4 files |

Dentro del test suite de custody se agregaron casos BDD (Given/When/Then):
- approved supplier → solicitud registra proveedor como destinatario
- supplier sin billetera → rechazo
- org no verificada como proveedor → rechazo
- earmark de proveedor + revisor aprobado → prepare procede
- earmark de proveedor cuya billetera cambió → reject en prepare

## Notas de diseño
- El earmark es un registro de intención/intended recipient; no altera el contrato
  on-chain. La transparencia muestra `recipient_label` (ahora el nombre del
  proveedor cuando aplica) como destino declarado del movimiento.
- `recipient_org_id` con `on delete restrict` evita huérfanos si se elimina una
  organización proveedora.
