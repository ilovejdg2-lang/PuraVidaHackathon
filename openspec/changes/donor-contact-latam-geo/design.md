## Context

Hoy `resq.profiles` solo guarda `id`/`active`/`platform_admin`; `GET /me` no expone contacto. Las campañas ya tienen `location` + `latitude`/`longitude` (migración `202612050001`) y listado público con `q`/`status`. Auth es Google vía Supabase; billetera Cavos aparte. Tipos compartidos viven en `packages/shared`; Nest no importa `@stellar/stellar-sdk` desde apps. Ver `proposal.md` para motivación.

## Goals / Non-Goals

**Goals:**

- Persistencia y API de contacto reutilizable en el perfil.
- Geo de emergencia + helpers LatAm en campañas, con filtros de mapa.
- Catálogo estático LatAm + cantones CR MVP en shared.
- Cambios mínimos alineados a Clean Architecture (shared → Nest use-cases → web).

**Non-Goals:**

- Login por teléfono o email/password.
- Catálogo completo de subdivisiones fuera de CR.
- Matching fino donante↔cantón en perfil (MVP: filtro por país; subdivisions helper son constraint de campaña).
- Rediseño visual / marca.
- Cambiar el flujo on-chain de donación (solo gate de contacto previo).

## Decisions

### 1. Columnas en `profiles` + JSONB/arrays en `campaigns`

- `resq.profiles`: `phone text`, `address_city text`, `country_code char(2)` (nullable).
- `resq.campaigns`: `country_code char(2)`, `subdivision_code text`, `subdivision_label text`, `helper_countries text[]` default `'{}'`, `helper_subdivisions jsonb` default `'[]'` (array de `{ countryCode, code, label }`).
- **Alternativa considerada:** tablas junction → más joins y migraciones; arrays/jsonb encajan con `categories text[]` ya usado en orgs.

### 2. Grants API

- Ampliar `grant update` en `resq.profiles` para que `resq_api` pueda actualizar columnas de contacto (hoy solo `update(active)`). Mantener insert mínimo de `id`.

### 3. API surface

- `PATCH /v1/me/profile` con body `{ phone, addressCity, countryCode }` (todos requeridos al completar gate; PATCH parcial opcional si al menos un campo).
- Extender `ActorProfile` con los tres campos.
- Create/Update campaign body + select SQL incluyen geo/helpers.
- `listPublic` acepta `country` y `donorCountry`:
  - `country`: `c.country_code = $n`
  - `donorCountry`: `(cardinality(helper_countries)=0 OR $n = any(helper_countries))`
- Campañas legacy con `country_code` null: aparecen en «ver todas» y en filtro por `country` solo si coinciden; con `donorCountry` se tratan como no restringidas solo si helpers vacíos **y** se incluye explícitamente `country_code is null` en “ver todas”, no en filtro por país de emergencia.

### 4. Shared catalog

- `packages/shared/src/latam-geo.ts`: `LATAM_COUNTRIES` (ISO + nombre), `CR_CANTONS` (código + label, lista corta MVP), helpers `isLatamCountryCode`, `findCanton`.
- Validación Zod en API y UI importan las mismas constantes.

### 5. Web UX

- Componente `ContactProfileForm` reutilizado en `/cuenta` y gate en `DonationFlow` / `DonationView` si contacto incompleto.
- Mapa: select país emergencia + toggle/select «Mi país puede ayudar» vs «Ver todas».
- `CampaignForm`: país obligatorio al crear; cantones CR si país=CR; multi-select helper countries; multi-select cantones helper si CR está en helpers.

### 6. Auth sin cambios

- No nuevos providers; Google + sesión Supabase existentes. Teléfono es dato de perfil, no factor de auth.

## Risks / Trade-offs

- [Campañas sin `country_code`] → Mitigation: nullable + UI pide país al editar; filtros documentados.
- [Helpers vacíos = abierto] puede sorprender → Mitigation: copy en formulario «vacío = cualquier país LatAm».
- [Grant amplio en profiles] → Mitigation: solo columnas de contacto vía use-case autenticado; no exponer admin fields en PATCH.
- [Lista CR incompleta] → Mitigation: MVP explícito; otros países country-only.

## Migration Plan

1. Añadir migración SQL después de `202612050001_…`.
2. Desplegar shared + API + web en el mismo corte (tipos breaking menores en `ActorProfile` / campaign DTOs).
3. Rollback: `down` no automatizado en este repo; revertir migración manualmente si hace falta (drop columns).

## Open Questions

Ninguna que bloquee el MVP; subdivisiones no-CR y matching cantón↔perfil quedan para un change posterior.
