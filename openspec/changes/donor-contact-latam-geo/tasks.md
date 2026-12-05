## 1. Shared types y catálogo LatAm

- [x] 1.1 Añadir `packages/shared/src/latam-geo.ts` con países LatAm ISO + cantones CR MVP y helpers de validación
- [x] 1.2 Extender `ActorProfile` con `phone`, `addressCity`, `countryCode` (nullable)
- [x] 1.3 Extender tipos de campaña (`CampaignSummary`/`Detail`, create/update) con country, subdivision y helpers; exportar desde `index.ts`

## 2. Migración PostgreSQL

- [x] 2.1 Crear migración para columnas de contacto en `resq.profiles` y ampliar grants de update
- [x] 2.2 En la misma migración (o siguiente), añadir `country_code`, subdivision, `helper_countries`, `helper_subdivisions` a `resq.campaigns` e índices útiles

## 3. API identidad (contacto)

- [x] 3.1 Implementar `PATCH /v1/me/profile` con validación Zod contra catálogo LatAm
- [x] 3.2 Extender `IdentityService.me` / select SQL para devolver campos de contacto

## 4. API campañas (geo + filtros)

- [x] 4.1 Extender create/update validation + service para persistir geo y helpers
- [x] 4.2 Extender `listPublic` (y controller query) con `country` y `donorCountry`
- [x] 4.3 Actualizar selects/mappers de summary/detail para incluir los nuevos campos

## 5. Web

- [x] 5.1 Formulario de contacto en `/cuenta` y gate progresivo en flujo de donar
- [x] 5.2 Campos de país/subdivisión/helpers en `CampaignForm`
- [x] 5.3 Filtros de país emergencia + «mi país / ver todas» en `/mapa` y cliente API

## 6. Verificación

- [x] 6.1 Ajustar o añadir tests unitarios/API afectados (identity/campaigns) al nuevo contrato
- [x] 6.2 Correr typecheck/lint relevante y anotar fallos residuales
