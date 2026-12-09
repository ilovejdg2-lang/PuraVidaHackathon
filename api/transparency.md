# Transparencia y trazabilidad (módulo 6)

Consulta pública de recaudación, custodia, desembolsos y evidencias. **No ejecuta pagos.**

## Fuente de verdad

| Métrica | Fuente |
|---|---|
| Recaudado confirmado | `sum(campaign_contributions.amount)` con `status='confirmed'` |
| Desembolsado confirmado | `sum(campaign_disbursements.amount)` con `status='confirmed'` |
| Devoluciones | `sum(campaign_contributions.amount)` con `status='refunded'` |
| En custodia | recaudado − desembolsado − devoluciones (registro local) |
| Destino declarado | `campaigns.fund_purpose` |
| Movimientos | unión de aportes (`donation_custody` / `refund`) y desembolsos |
| Evidencias públicas | `campaign_evidences` con `visibility='public'` y revisión `reviewed\|approved` |
| Explorer | `stellar.expert` Testnet a partir de `tx_hash` o `escrow_contract_id` |
| Sync | `campaign_sync_state` (conserva últimos datos si falla la red) |

Un donativo que entra al escrow aparece **una sola vez** como `donation_custody`. La recaudación histórica **no baja** al desembolsar.

Pendientes / fallidos / rechazados **no** suman a recaudado ni desembolsado.

## Materiales (bienes)

La transparencia de campaña también muestra cobertura material (solicitado / comprometido / recibido / **distribuido** / restante) desde necesidades y distribuciones Nest. **No es un claim on-chain** y no usa Stellar.

Ver [api/materials](./materials) y [how-to seguimiento](../docs/how-to/materials/material-tracking).

## Migración

```bash
psql "$PROVISION_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/202612040002_transparency.sql
```

Requiere la migración de campañas (`202612040001_campaigns.sql`) aplicada antes.

## Endpoints públicos

- `GET /v1/campaigns/:id/transparency`
- `GET /v1/campaigns/:id/movements?type=&status=&page=&pageSize=`
- `GET /v1/campaigns/:id/disbursements`
- `GET /v1/campaigns/:id/evidences`

Solo campañas con estado público (`active` / `paused` / `closed`). Borradores y canceladas → 404.

## Endpoints de organización (Bearer + manageCampaign)

- `POST /v1/campaigns/:id/disbursements`
- `POST /v1/campaigns/:id/disbursements/:id/status`
- `POST /v1/campaigns/:id/disbursements/:id/confirm` (registra hash Testnet; **no paga**)
- `POST /v1/campaigns/:id/evidences`

Confirmación: hash 64 hex + `operation_index`; unicidad `(network, tx_hash, operation_index)`.

## UI

- `/transparencia?campaignId=`
- Detalle de campaña → «Ver transparencia»
- `/organizacion/campanas/:id/transparencia` (solicitudes / evidencias)

## Guion de demo

1. Abrir campaña pública → Ver transparencia.
2. Confirmar aporte Testnet desde el flujo de donaciones (módulo de campañas/escrow).
3. Recargar transparencia: sube recaudado y custodia; un solo movimiento `donation_custody`.
4. En panel org: solicitar desembolso → revisión → aprobar → marcar enviada → confirmar con hash real.
5. Verificar que recaudado no baja, desembolsado sube, custodia baja; enlace Stellar Expert Testnet.
6. Publicar evidencia HTTPS revisada; comprobar que privadas no aparecen en GET público.
