# Evidencia — Cerrar brecha: estados por necesidad (issue #29)

**Repo/worktree:** `.agents/worktrees/gap-estados-necesidad` · rama `gap-estados-necesidad` (base `origin/dev`).
**Rol:** implementer (opencode) · Modo direct.
**Fecha:** 2026-12-06.

## Objetivo

Implementar el modelo de **6 estados por necesidad** en materiales/campaigns,
alineado con `business/Propuesta Inicial.docx`:

> La plataforma mostraría el estado de cada necesidad: **pendiente, parcialmente
> cubierta, cubierta, en compra, en tránsito o entregada**.

## Modelo implementado

Nuevo estado de ciclo de vida por necesidad material (`lifecycle_status`):

| Etapa | Semántica |
| --- | --- |
| `pendiente` | Sin compromisos activos. |
| `parcialmente_cubierta` | Hay compromisos activos pero no alcanzan lo solicitado. |
| `cubierta` | La cantidad solicitada quedó comprometida (recibida o por llegar). |
| `en_compra` | Hay aportes en modo compra (`delivery_mode='purchase'`) con cantidad pendiente. |
| `en_transito` | Hay aportes/compromisos en tránsito con cantidad pendiente. |
| `entregada` | Todo lo solicitado fue recibido y entregado a beneficiarios. |

### Retrocompatibilidad (mapeo de estados legados)

Los estados existentes se conservan intactos y se pliegan en la derivación:

| Estado legado | Contribuye a |
| --- | --- |
| `pending_delivery` / `registered` / `packaged` | `quantityCommitted` |
| `in_transit` | `hasTransitPending` |
| `partially_received` / `received` | `quantityReceived` |
| `cancelled` / rechazado | excluido de `quantityCommitted` |
| compra pendiente (`delivery_mode='purchase'` no recibida) | `hasPurchasePending` |

Exportado el helper `legacyStatusToLifecycleHint` para mapeo explícito de
etiquetas legadas → etapa nueva.

> **Actualización (fix B2, revisión PR #31):** el helper
> `legacyStatusToLifecycleHint` **se eliminó** por ser código muerto: estaba
> exportado y testeado pero sin ningún call-site en producción (el ciclo de
> vida se deriva de agregados cuantitativos, no del status legado). Se
> quitaron también sus tests. Ver sección "Fixes de revisión (PR #31)".

## Cambios

### `packages/shared/src/materials.ts`
- `materialNeedLifecycleStatuses` + `MaterialNeedLifecycleStatus`.
- `materialNeedLifecycleLabelsEs` (etiquetas ES para UI).
- `deriveNeedLifecycle()` — función pura, determinista y testeada.
- `CampaignNeedPublic` ahora incluye `lifecycleStatus: MaterialNeedLifecycleStatus | null` (null para necesidades económicas).

### Migración `supabase/migrations/202612060001_material_need_lifecycle.sql`
- `ALTER TABLE resq.campaign_needs ADD COLUMN lifecycle_status text NOT NULL DEFAULT 'pendiente'` con `CHECK` sobre los 6 valores.
- Índice `campaign_needs_lifecycle_idx (campaign_id, lifecycle_status)`.
- El campo es una caché desnormalizada: la API la recalcula y la refresca tras cada mutación material (no "on first read"; ver fix B3).

### `apps/api/src/materials/lifecycle.ts` (nuevo)
- `loadNeedFlowSignals` — detecta compra/tránsito pendientes.
- `computeNeedLifecycle` — agrega pledges + contribution lines + distribuciones y deriva el estado.
- `refreshNeedLifecycle` — recalcula y persiste la columna.
- Manejo defensivo (SAVEPOINT) ante esquemas previos a la migración de tracking.

### `apps/api/src/materials/service.ts`
- `presentNeed` ahora incluye `lifecycleStatus` derivado.
- `listNeedsForCampaign` carga señales por necesidad material.
- Refresco tras cada mutación: `createPledge`, `cancelPending`, `markInTransit`, `receive`, `rejectRemainder`.

### `apps/api/src/materials/tracking.service.ts`
- Helper `refreshContributionNeeds` + refresco tras: `createContribution`, `markInTransit`, `cancelUnpacked`, `receivePackage`, `distribute`.

### Web (`apps/web`)
- `src/materials/labels.ts`: `needLifecycleLabel()`.
- `app/campanas/[id]/CampaignDetailView.tsx`: Chip visual con el estado de ciclo de vida por necesidad material.

## Verificación

| Paso | Resultado |
| --- | --- |
| `pnpm typecheck` | ✅ verde (shared · stellar · api · web) |
| `pnpm lint` | ✅ verde (shared · stellar · api · web) |
| `pnpm build` | ✅ verde (packages + apps, incl. build Next) |
| shared `pnpm test` | ✅ 121/121 passed (8 files) |
| api `pnpm test` | ✅ 237/237 passed (19 files) |
| web `pnpm test` | ✅ 28/28 passed (4 files) |

Tests nuevos: `packages/shared/test/materials.spec.ts` → `describe("deriveNeedLifecycle")`
(6 casos: pendiente, parcial, cubierta, en compra, en tránsito, entregada).

## Fixes de revisión (PR #31)

Aplicados en este worktree tras la revisión del draft PR #31:

- **B1 (divergencia chip vs columna):** ambos caminos (chip en vivo `presentNeed`
  → `materialCoverage`, y caché persistida `refreshNeedLifecycle` →
  `loadCommittedReceived`) ya consumen la **misma fuente**: el
  `UNION ALL` de `material_pledges` + `material_contribution_lines` en
  `loadPledgeAggs` (service.ts). Se documentó el invariante en ambos lados
  para que no diverjan a futuro. No se cambió la semántica: una necesidad
  financiada solo por líneas de contribución muestra el mismo estado en el
  chip y en la columna.
- **B2 (código muerto):** se eliminó `legacyStatusToLifecycleHint` y sus tests
  (no tenía call-site en producción). El ciclo de vida se deriva de agregados,
  no de status legados.
- **B3 (comentario de migración):** se corrigió el comentario de
  `202612060001_material_need_lifecycle.sql` para reflejar que el refresco
  ocurre tras cada mutación material (no "on first read").
- **B4 (tests en CI):** se añadió el paso `pnpm --filter @humanitarian-platform/shared test`
  al job `typescript` de `.github/workflows/ci.yml` (api ya corría).
- **Menor:** los tests de mapeo legacy para `registered`/`packaged`/
  `partially_received`/`distributed` ya no aplican al eliminarse el helper
  (cláusula "si esos estados se manejan").

## Nota de migración

Aplicar `supabase/migrations/202612060001_material_need_lifecycle.sql`. Es
aditiva y retrocompatible: las filas existentes quedan en `'pendiente'` y se
recalculan en la primera mutación que las afecta. El rol `resq_api` ya tenía `SELECT/
INSERT/UPDATE` sobre `campaign_needs` (migración `202612050003`), por lo que no
se requieren `GRANT` adicionales.

## Scope / límites

- No se tocó custody/escrow ni auth. Único toque de infra: conectar el test de
  `packages/shared` en `.github/workflows/ci.yml` (fix B4).
- Al restringir `lifecycleStatus` a necesidades materiales, las necesidades
  económicas reciben `lifecycleStatus: null` (sin cambio de contrato público).
- La columna `lifecycle_status` es caché; la fuente de verdad es la derivación
  en tiempo de lectura (evita divergencia y actualiza ante cambios externos).
