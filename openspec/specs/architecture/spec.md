# architecture Specification

## Purpose

Esta es la especificación **viva** de la arquitectura **objetivo** del sistema.
Documenta a dónde apuntamos llegar, no el estado actual de la implementación:
una arquitectura hexagonal (Ports & Adapters) sobre un monolito NestJS, con
bounded contexts, y un único límite navegador↔backend vía un **BFF**. Rige el
diseño al que migramos.

## Requirements

### Requirement: Capas de ejecución objetivo

El sistema SHALL organizarse en cuatro capas de ejecución:

- **Capa 0 · Client** — `apps/web` (UI pura). Corre solo en el navegador; sin
  secretos; sin SDK de cadena; sin acceso externo directo.
- **Capa 1 · BFF** — módulo server-side dedicado al frontend (route handlers
  `/api/*`). Session/auth, guard de origen, `forward` a Nest. Sin negocio.
- **Capa 2 · Application** — `apps/api` (NestJS). Casos de uso + dominio
  (custodia, escrow, transparencia, identidad). Dueño de secretos.
- **Capa 3 · Infraestructura** — adapters externos: Postgres/Neon, Trustless
  Work, Stellar (`packages/stellar`), contratos Soroban (`contracts/*`).

#### Scenario: Mapeo de capas

- **WHEN** se inspecciona el monorepo
- **THEN** SHALL existir `apps/web` (client + BFF), `apps/api` (application),
  `packages/stellar` y `contracts/*` (infraestructura)

### Requirement: El límite navegador↔backend es un BFF

La capa 1 SHALL ser un **BFF (Backend for Frontend)** dedicado al cliente web. No
es un API Gateway: hay un solo backend y un solo cliente; no se routea entre
servicios ni se comparte edge con otros tipos de cliente. Si en el futuro hubiera
múltiples backends o tipos de cliente, se evaluará un API Gateway aparte.

#### Scenario: Naming de la capa 1

- **WHEN** se refiere a la capa 1
- **THEN** SHALL denominarse "BFF" (Backend for Frontend), no "API Gateway"

### Requirement: Límite único navegador↔backend

La UI (capa 0) MUST comunicarse únicamente con el BFF; MUST NOT llamar directo a
Nest ni a servicios externos.

#### Scenario: La UI no llama a Nest directo

- **WHEN** un componente client (capa 0) necesita datos o acciones de backend
- **THEN** SHALL emitir una petición al BFF (`/api/*`), no a
  `NEXT_PUBLIC_API_URL` ni a Trustless Work/Horizon/Stellar

#### Scenario: Inspección de llamadas client

- **WHEN** se escanea `apps/web` (client)
- **THEN** SHALL no aparecer `fetch` a `NEXT_PUBLIC_API_URL`, a
  `trustlesswork.com`, a `horizon-testnet` ni a `stellar.org`

### Requirement: Bounded contexts

El dominio del monolito SHALL partirse en **bounded contexts**. Cada uno SHALL
exponer su propia interfaz (puerto) y una implementación adapter; ninguno SHALL
depender de `pg`/red/Trustless Work/Stellar directo.

#### Scenario: Cada contexto con puerto y adapter

- **WHEN** se inspecciona un bounded context de `apps/api`
- **THEN** SHALL existir `repository.ts` (puerto), `postgres.repository.ts`
  (adapter) y el registro del adapter en el módulo

#### Scenario: El dominio no depende del adaptador

- **WHEN** un service de dominio necesita persistir o llamar a un servicio externo
- **THEN** SHALL depender de la interfaz (puerto), no de `pg` ni de la
  implementación concreta

### Requirement: Secretos solo en servidor

La capa client MUST NOT leer secretos (`TRUSTLESS_WORK_API_KEY`, credenciales de
DB, service-role) ni importar SDK de cadena.

#### Scenario: Sin secretos en client

- **WHEN** se escanea la capa client
- **THEN** SHALL no referenciarse `TRUSTLESS_WORK_API_KEY`, `process.env.API_URL`,
  `@stellar/*` ni `@humanitarian-platform/stellar`

### Requirement: Compatibilidad de contratos

La unificación del tráfico MUST conservar las rutas, respuestas y códigos HTTP
que ya consumen los clientes.

#### Scenario: Contrato preservado

- **WHEN** el BFF reenvía a Nest
- **THEN** SHALL mantener la misma forma de respuesta y códigos HTTP previos
