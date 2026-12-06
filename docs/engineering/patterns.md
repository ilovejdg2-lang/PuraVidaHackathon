# Patrones de diseño — uso actual y decisiones

Referencia: [refactoring.guru/design-patterns](https://refactoring.guru/design-patterns/catalog).

## Adapter — uso actual (object adapter)

Nuestra capa de acceso a datos implementa el **Adapter** (structural, objeto):

| Rol (guru) | En el repo |
| --- | --- |
| **Client** | `DonationsService` (dominio) |
| **Client Interface** | `DonationsRepository` (`apps/api/src/donations/repository.ts`) |
| **Adapter** | `PostgresDonationsRepository` + `PostgresDonationsTx` (`postgres.repository.ts`) |
| **Service** | `pg`/`PoolClient` + `IdentityDatabase.transaction` |

- `DonationsService` depende de `DonationsRepository` (token DI); no conoce `pg`.
- El adapter envuelve `IdentityDatabase`/`PoolClient` y traduce el SQL nativo.
- **Trade-offs del Adapter** (guru): cumple *Single Responsibility* y *Open/Closed* (se pueden agregar adapters sin tocar el cliente); a cambio aumenta complejidad (interfaces/clases extra). Acá lo aceptamos porque aísla el dominio de la DB.

## Trade-offs de la capa de datos (sin ORM vs con ORM)

| Enfoque | Pros | Contras |
| --- | --- | --- |
| **SQL crudo (`pg`)** (actual) | Control total; features nativas (advisory locks, JSONB); cero deps; transparente | Boilerplate; sin type-safe del query; migraciones manuales |
| **Kysely** | Query builder tipado sobre `pg`; sin codegen; raw como escape hatch | Inversión inicial; no cubre advisory locks/JSONB |
| **Drizzle** | Type-safe; SQL-first; liviano | Más inferencia de tipos; kit extra |
| **Prisma** | DX/typado alto; migraciones fáciles | DSL propio + engine binario + lock-in; choca con nuestro SQL nativo y migraciones |

**Decisión actual:** mantener SQL crudo en el adapter. Si el CRUD crece, sumar **Kysely** solo dentro del adapter (el dominio no cambia). Ver `docs/engineering/adapters.md`.

## Otros patrones del catálogo a evaluar (candidatos)

| Patrón | Por qué aplica acá |
| --- | --- |
| **Factory Method** | Crear adapters/repositorios (formaliza el DI actual) |
| **Strategy** | Intercambiar algoritmos (verificación Stellar, payout, validación) |
| **Observer** | Eventos de dominio / on-chain (contributed, disbursed) |
| **Facade** | Cliente TrustlessWork (simplifica el surface) |
| **Builder** | Construcción de payloads complejos (`deployPayload`/`fundPayload`) |
| **State** | Ciclo de vida de campaña/escrow (preparing→ready→funded→…) |
| **Command** | Operaciones idempotentes (intentos de contribución) |
| **Repository** (convención) | Ya aplicado vía port/adapter |

> La adopción se decide por **votación** (ver issue dedicado).
