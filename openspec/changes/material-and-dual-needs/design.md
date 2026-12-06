## Context

El camino económico existe: campañas, contribuciones, escrow TW, transparencia y `/cuenta/donativos`. No hay modelo de necesidades materiales ni reservas de cantidad. La semilla actual usa prefijos `[DEMO]` y nombres de ONG de prueba. El API usa el rol `resq_api` con grants explícitos; RLS no es requisito si solo ese rol escribe.

## Goals / Non-Goals

**Goals**

- Necesidades `economic` | `material` por campaña; una económica puede espejar `goal_amount`.
- Compromisos materiales con dropoff MVP, idempotencia, eventos de estado y recepción parcial.
- Disponibilidad atómica: `available_for_new = requested - accepted - (pledged - cancelled - accepted)`.
- Transparencia pública de materiales sin contactos privados ni claims Stellar.
- Semilla Testnet realista e idempotente; banner de entorno de pruebas.
- Conservar Cavos→TW→Stellar sin hashes/saldos inventados.

**Non-Goals**

- Mainnet, logística courier, inventario físico multi-almacén, matching automático de proveedores.
- RLS por fila si el API es el único cliente.
- Cambiar el nombre de marca o el look visual dominante.

## Decisions

- **Tablas**: `resq.campaign_needs`, `resq.material_pledges`, `resq.material_pledge_events`. Grants a `resq_api`. Columna `campaigns.demo` (o `fixture`) permanece interna; nombres públicos sin DEMO.
- **Disponibilidad**: calcular en transacción con `SELECT … FOR UPDATE` sobre la need; rechazar overshoot con error claro. Cancelación del remanente tras recepción parcial libera disponibilidad.
- **Estados de pledge**: `registered` → `pending_delivery` → `in_transit` → `partially_received` | `received` | `cancelled`. Dropoff es el único `delivery_mode` en MVP.
- **API Nest**: módulo `materials` (list needs, create/cancel/transit pledge, receive/reject org, list mine). Detalle de campaña y transparencia incluyen needs + stats de cobertura.
- **UI**: sección A dinero / B materiales en detalle; flujo `/campanas/[id]/aportar`; tracking con historial real; org en `/organizacion/campanas/[id]/materiales`; tabs Dinero | Materiales; banner Testnet en layout/header.
- **Semilla**: `seed-testnet-emergencies.mjs`; wrapper del script demo anterior. 6+ emergencias CR, mix de materiales + USDC, escrow honest (`preparing`/`none`/`failed` salvo C… reales en env).

## Risks / Trade-offs

- Concurrencia de pledges → bloquear la need en escritura; clave de idempotencia por donante.
- Recepción parcial mal contada → eventos con `quantity_delta` y columnas `quantity_pledged` / `quantity_received_accepted` / `quantity_cancelled`.
- Semilla realista confunde con emergencias reales → banner «Entorno de pruebas · Stellar Testnet» + flag interna `demo`.
- Donación económica bloqueada por auth interactiva → documentar; verificar API/UI sin inventar éxito on-chain.
