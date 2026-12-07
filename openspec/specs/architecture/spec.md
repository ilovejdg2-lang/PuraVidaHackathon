# architecture Specification

## Purpose

Esta es la especificación **viva** de la arquitectura **objetivo** del sistema.
Documenta a dónde apuntamos llegar, no el estado actual de la implementación:
una arquitectura hexagonal (Ports & Adapters) sobre un monolito NestJS, con
bounded contexts, y `apps/web` como cliente puro (el proxy vive en su propio
paquete).

## Requirements

### Requirement: Capas de ejecución objetivo

El sistema SHALL organizarse en cuatro capas, cada una en su paquete:

- **Capa 0 · Cliente** — `apps/web` (UI pura). Corre solo en el navegador; sin
  secretos; sin SDK de cadena; sin acceso externo directo.
- **Capa 1 · Proxy** — `apps/proxy` (nuevo paquete). Route handlers server-side
  (`/api/*`) que manejan session/auth y guard de origen, y **forward** a Nest.
  Sin negocio; no es un segundo backend.
- **Capa 2 · Backend** — `apps/api` (NestJS). API con casos de uso + dominio
  (custodia, escrow, transparencia, identidad). Dueño de secretos.
- **Capa 3 · Contratos (on-chain)** — smart contracts Soroban en `contracts/*`
  (WASM) desplegados en el ledger Stellar; se invocan por transacción, no corren
  como servicio Node.

Los servicios externos (Postgres/Neon, Trustless Work, Stellar/Horizon) **no**
son capas: son **adapters** que usan las capas 2 y 3.

#### Scenario: Mapeo de capas

- **WHEN** se inspecciona el monorepo
- **THEN** SHALL existir `apps/web` (cliente), `apps/proxy` (proxy), `apps/api`
  (backend) y `contracts/*` (contratos on-chain)

### Requirement: El proxy vive en su propio paquete

La capa Proxy SHALL ser un paquete separado (`apps/proxy`), no una subcarpeta de
`apps/web`. `apps/web` SHALL ser solo el cliente.

#### Scenario: apps/web es cliente puro

- **WHEN** se inspecciona `apps/web`
- **THEN** SHALL no contener route handlers `/api/escrow/*` ni el código del proxy

#### Scenario: Naming

- **WHEN** se describe la capa 1
- **THEN** SHALL denominarse "Proxy" (backend for frontend delgado del cliente), y
  no "BFF" ni "API Gateway" (hay un solo cliente y un solo backend)

### Requirement: Límite directo navegador↔proxy

La UI (capa 0) MUST comunicarse únicamente con el proxy; MUST NOT llamar directo a
servicios externos (Trustless Work/Horizon/Stellar).

#### Scenario: La UI llama al proxy

- **WHEN** un componente client (capa 0) necesita datos o acciones de backend
- **THEN** SHALL emitir una petición al proxy (`NEXT_PUBLIC_PROXY_URL`), no a
  Trustless Work/Horizon/Stellar

#### Scenario: Inspección de llamadas client

- **WHEN** se escanea `apps/web` (client)
- **THEN** SHALL no aparecer `fetch` a `trustlesswork.com`, a
  `horizon-testnet` ni a `stellar.org`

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

### Requirement: Sesión por cookie httpOnly same-origen

La autenticación SHALL usar sesión por cookie httpOnly servida desde el mismo
origen que la UI (opción 1), por recomendación OWASP; MUST NOT usar tokens
legibles por JavaScript (localStorage) para la sesión del navegador.

#### Scenario: Cookie no legible

- **WHEN** se evalúa la sesión en el navegador
- **THEN** SHALL ser una cookie httpOnly, no accesible por JavaScript

### Requirement: Control del vector CSRF

Al usar cookies de sesión, SHALL mitigarse explícitamente el CSRF en operaciones
mutantes: `SameSite` + verificación de origen (o token anti-CSRF).

#### Scenario: Origen verificado

- **WHEN** llega una petición mutante autenticada por cookie
- **THEN** SHALL verificarse que `Origin`/`Referer` coincide con el origen esperado,
  o incluir un token anti-CSRF válido

### Requirement: Compatibilidad de contratos

La unificación del tráfico MUST conservar las rutas, respuestas y códigos HTTP
que ya consumen los clientes.

#### Scenario: Contrato preservado

- **WHEN** el proxy reenvía a Nest
- **THEN** SHALL mantener la misma forma de respuesta y códigos HTTP previos
