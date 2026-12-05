## Why

ResQ Network ya permite donar dinero en Stellar Testnet, pero las emergencias reales también piden materiales (agua, kits, colchonetas). Sin necesidades materiales, el mapa y el detalle de campaña solo cuentan la mitad del apoyo que una organización puede recibir.

## What Changes

- Añadir necesidades duales por campaña: una vía económica (USDC) y cero o más necesidades materiales con unidades y cantidades.
- Permitir compromisos materiales con entrega en punto (dropoff), reserva atómica de disponibilidad, recepción parcial y cancelación del remanente.
- Extender detalle de campaña, transparencia pública, historial del donante y recepción por la organización.
- Sustituir la semilla DEMO por emergencias Testnet realistas (nombres sin prefijo DEMO; bandera interna `demo`/`fixture`).
- Mostrar un aviso discreto de entorno de pruebas · Stellar Testnet en la UI.
- Conservar el flujo económico Cavos → Trustless Work → Stellar sin inventar hashes ni saldos.

## Capabilities

### New Capabilities

- `material-needs`: necesidades materiales, compromisos, disponibilidad atómica, recepción parcial y seguimiento.
- `dual-campaign-needs`: campaña con sección económica y sección de materiales; cobertura y «cuánto falta» por ítem.

### Modified Capabilities

- `economic-donations`: el CTA «Donar dinero» puede asociarse a una necesidad económica cuando exista; las etiquetas de estado se aclaran sin cambiar la reconciliación on-chain.

## Impact

Migración incremental en `resq` (`campaign_needs`, `material_pledges`, `material_pledge_events`). Tipos en `packages/shared`. Módulo Nest `materials` y extensiones de campañas/transparencia. Páginas web de aporte, seguimiento, recepción organizacional y pestañas en `/cuenta/donativos`. Script de semilla Testnet. Sin cambios de marca. Solo Testnet.
