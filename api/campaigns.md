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

Donaciones solo si `status=active` y `escrow_status=ready`.

## UI
- `/campanas` listado público
- `/campanas/[id]` detalle
- `/organizacion/campanas` panel
- `/organizacion/campanas/nueva` alta
- `/organizacion/campanas/[id]/editar` edición
