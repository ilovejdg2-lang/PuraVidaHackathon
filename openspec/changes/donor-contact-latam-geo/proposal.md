## Why

Las emergencias humanitarias de ResQ operan en varios países de LatAm, pero el donante solo ve campañas por texto/coordenadas y no tiene un perfil de contacto reutilizable. Hace falta geo de emergencia + países (y cantones CR) que pueden ayudar, y datos de contacto progresivos sin abandonar el login con Google.

## What Changes

- Extender el perfil del donante con teléfono, dirección/ciudad y país (ISO), rellenados de forma progresiva (idealmente en el primer donativo) y reutilizados después.
- Exponer esos campos en `GET /me` y permitir actualizarlos con `PATCH` de perfil.
- Añadir a cada campaña: país de la emergencia (ISO), subdivisión administrativa opcional (código + etiqueta), y listas de países/subdivisions habilitados para ayudar.
- Filtrar listado/mapa por país de emergencia y por país del donante (quién puede ayudar), con opción de «ver todas».
- Conservar `latitude`/`longitude` existentes y no romper el módulo de transparencia.
- Datos de referencia estáticos en `packages/shared`: países LatAm ISO; lista pequeña de cantones de Costa Rica para el MVP.

## Capabilities

### New Capabilities

- `donor-contact-profile`: campos de contacto del perfil, gate progresivo en el primer donativo, lectura vía `/me` y actualización con PATCH.
- `campaign-latam-geo`: geo de campaña (país + subdivisión), países/subdivisions ayudantes, filtros de mapa/listado por país de emergencia y país donante.

### Modified Capabilities

Ninguna. `raise-on-chain` y `cavos-embedded-wallet` no cambian sus requisitos; el auth sigue siendo Google + Cavos sin login por teléfono.

## Impact

- `packages/shared`: tipos de perfil/campaña + catálogo LatAm/CR.
- `supabase/migrations`: columnas de contacto en `resq.profiles` y geo/helpers en `resq.campaigns` (JSONB o arrays).
- `apps/api`: use-cases Nest de identidad y campañas (sin `@stellar/stellar-sdk` en apps).
- `apps/web`: formulario de contacto (cuenta / primer donar), picker de país en mapa, campos geo en formulario de campaña.
- Fuera de alcance: login por teléfono/email-password, cambio de marca/tema, subdivisiones completas fuera de CR.
