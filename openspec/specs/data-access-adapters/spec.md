# data-access-adapters Specification

## Purpose

El dominio NestJS depende de puertos de acceso a datos (interfaces) y no de `pg` en crudo; las features nativas de Postgres quedan encapsuladas en el adapter.

## Requirements

### Requirement: Dominio dependiente de puerto

El dominio del contexto donations MUST depender de `DonationsRepository` y no importar `pg`/`PoolClient`.

#### Scenario: Compilación del servicio

- **WHEN** se compila `DonationsService`
- **THEN** SHALL no aparecer imports de `pg` en el dominio

### Requirement: SQL nativo en el adapter

Las features nativas de Postgres MUST ejecutarse dentro del adapter (`postgres.repository.ts`).

#### Scenario: Ubicación de las features

- **WHEN** se inspecciona el adapter
- **THEN** `pg_advisory_xact_lock`, `hashtextextended`, `::uuid`/`::text`, `jsonb` e `interval` SHALL residir allí

### Requirement: Comportamiento conservado

El comportamiento, mensajes y tipos de respuesta MUST conservarse.

#### Scenario: Suite de pruebas

- **WHEN** se ejecutan las pruebas Vitest existentes
- **THEN** SHALL seguir verdes sin modificar expectativas
