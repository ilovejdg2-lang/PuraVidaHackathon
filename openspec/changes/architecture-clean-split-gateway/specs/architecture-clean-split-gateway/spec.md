# architecture-clean-split-gateway Specification

## Purpose

El sistema separa de forma explícita lo que corre en el navegador (capa 0) del
servidor, con el servidor de la web (Next) como único puerto de entrada desde la UI hacia el
backend NestJS. Se establece una frontera única y una arquitectura hexagonal
(Ports & Adapters).

## Requirements

### Requirement: Límite único navegador↔backend

La UI del navegador MUST comunicarse únicamente con el gateway del servidor; MUST
NOT llamar directamente a la API NestJS ni a servicios externos.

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
- **THEN** SHALL existir un módulo del servidor de la web (p. ej. `src/server/gateway/`) que
  contenga los route handlers y el guard de origen, sin mezclarse con la UI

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
