# Campañas (módulo 2)

## Migración
Aplicar después de la identidad:

```bash
psql "$PROVISION_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/202612040001_campaigns.sql
```

## Endpoints
| Método | Ruta | Auth | Uso |
|---|---|---|---|
| GET | `/v1/campaigns` | No | Listado público (`q`, `status`, `page`, `pageSize`) |
| GET | `/v1/campaigns/:id` | No | Detalle público (sin borradores) |
| GET | `/v1/me/campaigns` | Sí | Campañas de las membresías del usuario |
| GET | `/v1/me/campaigns/:id` | Sí | Detalle privado si hay membresía |
| POST | `/v1/campaigns` | Sí | Crear (organización validada por membresía operador) |
| PATCH | `/v1/campaigns/:id` | Sí | Editar campos no financieros |
| POST | `/v1/campaigns/:id/status` | Sí | Transición de estado con motivo |
| POST | `/v1/campaigns/:id/escrow` | Sí | Preparación / contractId del escrow |
| POST | `/v1/campaigns/:id/contributions` | Sí | Registrar aporte; solo `confirmed` suma al progreso |

## Estados
Publicación: `draft → active|cancelled`, `active → paused|closed|cancelled`, `paused → active|closed|cancelled`.

Cumplir la meta no libera fondos. Cerrar o cancelar no borra aportes ni modifica el escrow.

Donaciones económicas solo si `status=active` y `escrow_status=ready`.

Al pasar a `active`, Nest puede encolar avisos sandbox en `mail_outbox` según preferencias geo (sin SMTP). Ver [materiales](./materials).

## Necesidades y puntos materiales

El detalle de campaña también expone necesidades duales y puntos de entrega/compra:

| Método | Ruta | Uso |
|---|---|---|
| GET | `/v1/campaigns/:id/needs` | Económicas + materiales (cobertura) |
| GET | `/v1/campaigns/:id/material-points` | Dropoff / purchase (`demo` en Liberia) |

Documentación del módulo completo: [api/materials](./materials). How-to: [materiales](../docs/how-to/materials/index).

## UI
- `/campanas` listado público
- `/campanas/[id]` detalle (necesidades + dónde comprar / entregar)
- `/campanas/[id]/aportar` aporte material multi-ítem
- `/organizacion/campanas` panel
- `/organizacion/campanas/nueva` alta
- `/organizacion/campanas/[id]/editar` edición
- `/organizacion/campanas/[id]/materiales` recepción y distribución
