## Why

El dominio NestJS ejecutaba SQL en crudo (`db.query`) con `pg` expuesto. Para
invertir la dependencia y permitir intercambiar el backend de datos, se introduce
una capa de puertos/adaptadores: el dominio depende de interfaces; el SQL nativo de
Postgres queda dentro del adapter.

## What Changes

- Patrón port/adapter por bounded context: `repository.ts` (puerto) +
  `postgres.repository.ts` (adapter).
- Referencia completa en **donations**; resto de contextos documentados como TODO.
- Todo el SQL nativo (`pg_advisory_xact_lock`, `hashtextextended`, `::uuid`/`::text`,
  `jsonb`, `interval`) vive dentro del adapter.

## Capabilities

### New Capabilities

- `data-access-adapters`: acceso a datos vía puertos; Postgres como adapter.

## Impact

No cambia SQL, esquema ni comportamiento. `DonationsService` depende de
`DonationsRepository` (token de inyección).
