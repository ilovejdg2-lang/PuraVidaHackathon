# deployment-infra Specification

## Purpose

La configuración de plataformas y el provisionamiento viven en `infra/`, con topología Vercel + Render + Neon + Auth.js, secretos como plantillas, database branching de Neon y scaffold OpenTofu.

## Requirements

### Requirement: Capa infra por plataforma

El repositorio MUST contener `infra/` con configuración por plataforma (vercel/render/neon/auth/gcp).

#### Scenario: Estructura de infra

- **WHEN** se listan las subcarpetas de `infra/`
- **THEN** SHALL existir `vercel.json`, `render.yaml` y README por plataforma
- **AND** `vercel.json` del frontend SHALL ser el único archivo que Vercel lee:
  `apps/web/vercel.json` (porque `rootDirectory` del proyecto es `apps/web`).
  No se duplica en `infra/vercel/` ni en la raíz.

### Requirement: Secretos como plantillas

Los secretos MUST documentarse como `.env.example`, sin valores reales.

#### Scenario: Revisión de plantillas

- **WHEN** se abre `infra/auth/.env.example`
- **THEN** SHALL no contener secretos válidos

### Requirement: Topología de despliegue documentada

La topología Vercel + Render + Neon + Auth.js MUST estar documentada.

#### Scenario: Documento de despliegue

- **WHEN** se abre `docs/how-to/deployment.md`
- **THEN** SHALL describir capas y env cross-service

### Requirement: Helper de database branching de Neon

El sistema MUST proveer un helper de database branching de Neon usando el CLI `neonctl`.

#### Scenario: Comandos de branch

- **WHEN** se ejecuta `infra/neon/branch.sh`
- **THEN** SHALL exponer create/list/delete/conn

### Requirement: Scaffold OpenTofu de Neon

El sistema MUST proveer un scaffold OpenTofu para provisionar el proyecto Neon.

#### Scenario: Plan de tofu

- **WHEN** se revisa `infra/neon/opentofu/main.tf`
- **THEN** SHALL definir el provider external y outputs del proyecto
