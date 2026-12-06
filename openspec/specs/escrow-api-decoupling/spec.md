# escrow-api-decoupling Specification

## Purpose

El API NestJS es dueño de los datos y el flujo de escrow/donaciones; el frontend `apps/web` queda como UI + proxies delgados, sin lógica de acceso a datos ni dependencias de `pg`/Stellar.

## Requirements

### Requirement: Endpoints de donación y escrow en el API

El sistema MUST exponer en la API NestJS `POST /v1/donations/{preview,prepare,submit}` y `POST /v1/escrow/{deploy,fund,send-transaction}`.

#### Scenario: Preparación de donativo

- **WHEN** un cliente autenticado prepara un donativo de campaña
- **THEN** el sistema SHALL devolver el intento con su `unsignedXdr`

### Requirement: Frontend sin lógica de datos

`apps/web` MUST NOT contener lógica de acceso a datos ni imports de `pg` ni de `@humanitarian-platform/stellar`.

#### Scenario: Inspección del frontend

- **WHEN** se escanea `apps/web`
- **THEN** SHALL no aparecer queries SQL ni imports de `pg`/stellar

### Requirement: Compatibilidad de respuestas

Los flujos MUST conservar las respuestas y códigos HTTP previos.

#### Scenario: Entrada inválida

- **WHEN** un monto inválido llega al endpoint
- **THEN** el sistema SHALL responder 4xx con el mismo formato de error
