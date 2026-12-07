# architecture Specification

## Purpose

La arquitectura del sistema es **hexagonal (Ports & Adapters)** por capas de
ejecución, con un único límite navegador↔backend vía gateway. Esta es la
especificación viva de arquitectura (documento de decisión que reemplaza ADRs).
El change de origen es `architecture-clean-split-gateway`.

## Requirements

### Requirement: Capas de ejecución

El sistema SHALL organizarse en cuatro capas de ejecución:

- **Capa 0 · Client** — `apps/web` (UI). Corre solo en el navegador; sin
  secretos; sin SDK de cadena; sin acceso externo directo.
- **Capa 1 · Gateway/BFF** — módulo server-side explícito (route handlers
  `/api/*`). Autenticación/session, guard de origen, `forward` a Nest. Sin
  negocio.
- **Capa 2 · Application** — `apps/api` (NestJS). Casos de uso + dominio
  (custodia, escrow, transparencia, identidad). Dueño de secretos.
- **Capa 3 · Infraestructura** — adapters externos: Postgres/Neon, Trustless
  Work, Stellar (`packages/stellar`), contratos Soroban (`contracts/*`).

#### Scenario: Mapeo de capas

- **WHEN** se inspecciona el monorepo
- **THEN** SHALL existir `apps/web` (client + gateway), `apps/api` (application),
  `packages/stellar` y `contracts/*` (infraestructura)

### Requirement: Límite único navegador↔backend

La UI del navegador MUST comunicarse únicamente con el gateway; MUST NOT llamar
directo a Nest ni a servicios externos.

#### Scenario: La UI no llama a Nest directo

- **WHEN** un componente client (capa 0) necesita datos o acciones de backend
- **THEN** SHALL emitir una petición al gateway (`/api/*`), no a
  `NEXT_PUBLIC_API_URL` ni a Trustless Work/Horizon/Stellar

#### Scenario: Inspección de llamadas client

- **WHEN** se escanea `apps/web` (client)
- **THEN** SHALL no aparecer `fetch` a `NEXT_PUBLIC_API_URL`, a
  `trustlesswork.com`, a `horizon-testnet` ni a `stellar.org`

### Requirement: Gateway separado de la UI

El gateway MUST vivir en un módulo server-side explícito, separado de los
componentes de presentación.

#### Scenario: Ubicación del gateway

- **WHEN** se inspecciona `apps/web`
- **THEN** SHALL existir un módulo BFF que contenga los route handlers y el guard
  de origen, sin mezclarse con la UI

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

- **WHEN** el gateway reenvía a Nest
- **THEN** SHALL mantener la misma forma de respuesta y códigos HTTP previos
