---
rendering: static
title: Materiales
description: Necesidades, aportes PV/PK, recepción, distribución, chat y preferencias geo.
---

# Materiales

Módulo Nest en `apps/api/src/materials`. **Off-chain:** no usa `@stellar/stellar-sdk`. Los donativos USDC siguen en campañas / custodia.

Helpers compartidos: `@humanitarian-platform/shared` (`materials`, códigos públicos, QR de etiqueta, geo-mail).

## Migraciones

Ver [docs/how-to/materials/apply-migrations](../docs/how-to/materials/apply-migrations).

## Endpoints públicos

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/v1/campaigns/:id/needs` | Necesidades (económicas + materiales) y cobertura |
| GET | `/v1/campaigns/:id/material-points` | Puntos de entrega / compra |
| GET | `/v1/material-codes/:code` | Lookup `PV-…` / `PK-…` sin teléfono ni nota de contacto |

## Donante (Bearer)

| Método | Ruta | Uso |
| --- | --- | --- |
| POST | `/v1/material-pledges` | Compromiso de una línea |
| GET | `/v1/me/material-pledges` | Historial pledges |
| GET | `/v1/me/material-pledges/:id` | Detalle pledge |
| POST | `/v1/me/material-pledges/:id/cancel` | Cancelar |
| POST | `/v1/me/material-pledges/:id/in-transit` | Marcar tránsito |
| POST | `/v1/material-contributions` | Aporte multi-ítem (`PV-…`) |
| GET | `/v1/me/material-contributions` | Historial aportes |
| GET | `/v1/me/material-contributions/:id` | Detalle + eventos + paquetes |
| POST | `/v1/me/material-contributions/:id/packages` | Armar paquetes `PK-…` |
| POST | `/v1/me/material-contributions/:id/in-transit` | Tránsito del aporte |
| POST | `/v1/me/material-contributions/:id/cancel` | Cancelar |
| GET/POST | `/v1/me/material-contributions/:id/chat` | Hilo donante ↔ org |
| PATCH | `/v1/me/geo-prefs` | Preferencias de aviso por zona (identity) |

## Organización (Bearer + membresía)

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/v1/me/campaigns/:id/material-pledges` | Pledges de la campaña |
| POST | `/v1/me/material-pledges/:id/receive` | Recibir pledge |
| POST | `/v1/me/material-pledges/:id/reject-remainder` | Rechazar resto |
| POST | `/v1/me/campaigns/:id/material-points` | Alta de punto |
| POST | `/v1/me/material-packages/receive` | Recibir por código de paquete |
| POST | `/v1/me/campaigns/:id/material-distributions` | Distribuir por necesidad |

Al publicar una campaña (`status → active`), Nest puede encolar filas en `mail_outbox` según geo prefs. **Sandbox; sin SMTP.**

## UI

| Rol | Ruta |
| --- | --- |
| Donante aportar | `/campanas/[id]/aportar` |
| Historial | `/cuenta/donativos?tab=materiales` |
| Seguimiento aporte | `/cuenta/donativos/materiales/aportes/[id]` |
| Etiquetas | `/cuenta/donativos/materiales/aportes/[id]/etiquetas` |
| Pledge legacy | `/cuenta/donativos/materiales/[id]` |
| Org materiales | `/organizacion/campanas/[id]/materiales` |
| Prefs geo | `/cuenta` (Mi cuenta) |

## How-to

- [Hub materiales](../docs/how-to/materials/index)
- [Dogfood seguimiento](../docs/how-to/materials/material-tracking)
- [Etiquetas](../docs/how-to/materials/etiquetas-qr)
