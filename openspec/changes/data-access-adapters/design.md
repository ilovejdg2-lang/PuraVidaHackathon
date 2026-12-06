## Diseño

- `apps/api/src/donations/repository.ts`: tipos + `DonationsTx` + clase abstracta
  `DonationsRepository` (token DI).
- `apps/api/src/donations/postgres.repository.ts`: `PostgresDonationsTx` (recibe
  `PoolClient`) y `PostgresDonationsRepository` (usa `IdentityDatabase.transaction`).
- `donations.module.ts` registra `{ provide: DonationsRepository, useClass: PostgresDonationsRepository }`.
- Inventario de contextos pendientes (identity, custody, materials, campaigns) en
  `docs/engineering/adapters.md`.
