# architecture Specification

## Purpose

Esta es la especificación **viva** de la arquitectura **objetivo** del sistema.
Documenta a dónde apuntamos llegar, no el estado actual de la implementación:
una arquitectura hexagonal (Ports & Adapters) sobre un monolito NestJS, con
bounded contexts, y el navegador conectado al backend únicamente a través del
servidor de la propia web (Next), que actúa como proxy delgado.

## Requirements

### Requirement: Capas de ejecución objetivo

El sistema SHALL organizarse en las siguientes capas de ejecución:

- **Capa 0 · Cliente** — `apps/web` (UI pura). Corre solo en el navegador; sin
  secretos; sin SDK de cadena; sin acceso externo directo.
- **Capa 1 · Proxy** — los route handlers `/api/*` del servidor de la web (Next).
  Session/auth, guard de origen, `forward` a Nest. Sin negocio. No es un segundo
  backend.
- **Capa 2 · Backend** — `apps/api` (NestJS). API con casos de uso + dominio
  (custodia, escrow, transparencia, identidad). Dueño de secretos.
- **Capa 3 · Contratos (on-chain)** — smart contracts Soroban en `contracts/*`
  (WASM) desplegados en el ledger Stellar; se invocan por transacción, no corren
  como servicio Node.

Las capas 0 y 1 **no** son carpetas aparte: comparten `apps/web`; son dos
runtimes del mismo deployable (navegador vs servidor Next). Los servicios externos
(Postgres/Neon, Trustless Work, Stellar/Horizon) **no** son capas: son
**adapters** que usan las capas 2 y 3.

#### Scenario: Mapeo de capas

- **WHEN** se inspecciona el monorepo
- **THEN** SHALL existir `apps/web` (cliente + proxy), `apps/api` (backend) y
  `contracts/*` (contratos on-chain)

### Requirement: La capa intermedia no es un BFF ni un API Gateway

No existe un **BFF (Backend for Frontend)** separado: un BFF implica un backend
dedicado por tipo de cliente (web y mobile), y aquí hay un solo cliente (web).
Tampoco existe un **API Gateway**: hay un solo backend. La capa intermedia es el
propio servidor de la web (Next): sus route handlers manejan session/auth y
reenvían a Nest; es parte de la misma aplicación web, no un segundo backend.

#### Scenario: Naming de la capa intermedia

- **WHEN** se refiere a la capa 1
- **THEN** SHALL denominarse "Proxy" (proxy delgado del servidor de la web hacia
  Nest), y no como "BFF" ni como "API Gateway"

### Requirement: Límite único navegador↔backend

La UI (capa 0) MUST comunicarse únicamente con el Proxy (servidor de la web);
MUST NOT llamar directo a Nest ni a servicios externos.

#### Scenario: La UI no llama a Nest directo

- **WHEN** un componente client (capa 0) necesita datos o acciones de backend
- **THEN** SHALL emitir una petición al Proxy (`/api/*`), no a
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

- **WHEN** el Proxy reenvía a Nest
- **THEN** SHALL mantener la misma forma de respuesta y códigos HTTP previos
