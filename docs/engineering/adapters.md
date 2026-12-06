# Data-access ports/adapters (capa de adapters)

El dominio de la API NestJS no debe depender de `pg` en crudo. Cada bounded
context expone un **puerto** (interfaz) en `repository.ts` y una
implementación **adapter Postgres** en `postgres.repository.ts`, que recibe
`IdentityDatabase` y encapsula todo el SQL nativo.

## Patrón

Por cada bounded context:

1. `apps/api/src/<context>/repository.ts` — define:
   - los tipos de fila/proyección que el dominio consume (sin tipos de `pg`);
   - la interfaz `DonationsTx`-equivalente con las operaciones disponibles
     dentro de una transacción;
   - la clase abstracta `XRepository` que actúa como token de inyección de
     NestJS (contiene `transaction(...)` y operaciones de repositorio de nivel
     superior como `listPending()`).
2. `apps/api/src/<context>/postgres.repository.ts` — implementa el puerto:
   - `PostgresXTx` (interna) recibe un `PoolClient` y ejecuta las queries,
     con el SQL nativo actual (features de Postgres incluidas);
   - `PostgresXRepository extends XRepository` usa `IdentityDatabase.transaction`
     internamente y expone `transaction(work)` con la sesión tipada.
3. El módulo registra el adapter contra el puerto:
   ```ts
   providers: [
     XService,
     { provide: XRepository, useClass: PostgresXRepository },
   ],
   ```
4. El service inyecta `@Inject(XRepository)` y ya **no** importa
   `type { PoolClient } from 'pg'` ni ejecuta `db.query` directo.

### Reglas

- La transacción sigue siendo `IdentityDatabase.transaction`; el adapter la usa
  internamente.
- Las reglas de negocio (validaciones, excepciones de dominio, llamadas a
  Stellar/Trustless Work) permanecen en el service; el adapter solo persiste.
- No se cambia el SQL resultante ni el esquema.
- No se cambian los tipos de respuesta de los controllers.

## Contexto canónico: Donations ✅

- `apps/api/src/donations/repository.ts` (puerto).
- `apps/api/src/donations/postgres.repository.ts` (adapter).
- `apps/api/src/donations/service.ts` depende de `DonationsRepository`.
- `apps/api/src/donations/donations.module.ts` registra el adapter.
- SQL movido intacto: `pg_advisory_xact_lock`, `hashtextextended`, casts
  `::uuid`/`::text`, `jsonb` (vía `select *` de `donation_targets`),
  `interval '30 seconds'`.

## Inventario de sitios a migrar (TODO)

El patrón debe extenderse a los demás contextos que aún usan `db.query` /
`PoolClient` directo. Pendientes:

| Contexto | Archivo | Uso no migrado |
| --- | --- | --- |
| identity | `apps/api/src/identity/service.ts` | wallets/profiles, SAVEPOINTs, challenges, geo-prefs |
| custody | `apps/api/src/custody/service.ts` | operaciones de custodia/billeteras |
| materials | `apps/api/src/materials/service.ts`, `tracking.service.ts` | necesidades y tracking de bienes |
| campaigns | `apps/api/src/campaigns/service.ts` | campañas/escrow |

> TODO: migrar estos contextos al patrón de puertos/adaptadores arriba
> descrito. Cada uno debe quedar con el mismo shape que Donations
> (`repository.ts` + `postgres.repository.ts` + registro en el módulo).
> No dejar refactors a medias que rompan builds.
