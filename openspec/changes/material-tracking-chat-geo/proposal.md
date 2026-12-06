## Why

Un compromiso material de un solo ítem no alcanza cuando una persona lleva agua y kits al mismo punto, ni cuando la organización tiene que recibir un paquete por código, distribuir lo recibido y hablar con quien aportó. El correo por zona tampoco existe: publicar una campaña no avisa a quien pidió enterarse.

## What Changes

- Aportes de varios ítems (`material_contributions` + líneas) con código público `PV-…`, sin dejar de leer `material_pledges`.
- Puntos de entrega y de compra (dirección, sin GPS en vivo). Semilla ilustrativa en Liberia (`demo=true`).
- Envíos, paquetes con código `PK-…` para etiqueta/QR, recepción de la organización con bloqueo `FOR UPDATE` y distribución con cantidad distribuida en transparencia.
- Chat mínimo donante ↔ organización sobre el aporte.
- Preferencias de correo por país o subdivisión y bandeja `mail_outbox` en sandbox al publicar una campaña. No se envía correo real.
- El flujo de dinero (Cavos, Trustless Work, Stellar) no cambia de contrato ni de reconciliación.

## Capabilities

### New Capabilities

- `material-tracking`: códigos públicos, aportes multi-ítem, paquetes, recepción, distribución, chat y correo sandbox por geo.

### Modified Capabilities

Ninguna. `material-needs` sigue vigente para compromisos de una línea. `economic-donations`, `raise-on-chain` y `cavos-embedded-wallet` no cambian sus requisitos.

## Impact

- Migración `supabase/migrations/202612050005_material_tracking.sql`.
- Helpers en `packages/shared` (códigos, cantidades, QR de etiqueta, preferencia de correo).
- Módulo Nest `materials` y un encolado al pasar una campaña a `active`.
- Web: aportar varios ítems, etiquetas, seguimiento, recepción por código, chat, preferencias en Mi cuenta, columna distribuida.
- Fuera de alcance: GPS en vivo, SMTP real, borrar `material_pledges`.
