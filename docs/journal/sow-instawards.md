---
rendering: static
title: Instawards — Statement of Work (30-Day Scoped Engagement)
description: Entregable del Instaward — plataforma humanitaria CORA sobre Stellar.
---

# Instawards SOW — Humanitarian Platform (CORA)

## 1. Project & Team Information

| Campo | Valor |
| --- | --- |
| **Project Name** | CORA — Humanitarian Platform |
| **Builder / Team Name** | Angie Alpízar Porras, Elian Camilo Fajardo Gutierrez, Daniel Emil Elizondo, María del Mar Díaz Ruiz, Andrés Peña Castillo |
| **Primary Contact (Name + Email)** | María del Mar Díaz Ruiz (maria.diaz.ruiz@est.una.ac.cr) |
| **Ambassador Chapter** | (a completar por el Chapter Lead) |
| **Ambassador Chapter Lead** | (a completar por el Chapter Lead) |
| **Date Submitted** | 2026-12-07 |
| **Suggested Sprint Start Date** | 2026-12-07 |

### Participantes

| Nombre | GitHub | Email (de firmas de commits) |
| --- | --- | --- |
| Angie Alpízar Porras | `Ansllxs` | angiealpizarp@gmail.com |
| Elian Camilo Fajardo Gutierrez | `Camilo-FG` | elian.fajardo.gutierrez@est.una.ac.cr |
| Daniel Emil Elizondo | `Gvrh05` | delizondogutierrez@gmail.com |
| María del Mar Díaz Ruiz | `mdmdiaz25` | maria.diaz.ruiz@est.una.ac.cr |
| Andrés Peña Castillo | `lapc506` | lapc506@gmail.com |

## 2. Instawards Overview & Intent

Instawards apoyan trabajo corto, claramente acotado y orientado a ejecución que hace
progreso tangible hacia Stellar. Este SOW es el compromiso compartido entre el Builder
y el Chapter Lead sobre qué se entregará, por qué importa y cómo se verificará el éxito.

## 3. Problem Statement & Objective

| Pregunta | Respuesta |
| --- | --- |
| **Problema** | Las organizaciones humanitarias no tienen una vía auditable y de bajo costo para recibir donaciones on-chain (USDC/Stellar) y desembolsarlas con custodia verificable. La infraestructura humanitaria en Stellar es incipiente: faltan contratos Soroban de campañas/escrow, una API desacoplada del frontend, y una capa consistente de tokens/identidad. |
| **Objetivo (30 días)** | Un contrato Soroban de donaciones con escrow en testnet, una API NestJS desacoplada (lógica de DB/escrow en el API, no en web), y un frontend Next.js con sistema de diseño SSOT, autenticación Google/GitHub y Storybook — todo verificado por CI en Stellar testnet. |
| **Por qué ahora** | Es la base para un SCF Build Award posterior; sin esta capa, el siguiente paso no tiene dónde apoyarse. |

## 4. Scope of Work (30-Day Deliverables)

### 4.1 In-Scope Deliverables

| # | Deliverable | Descripción | Por qué importa |
| --- | --- | --- | --- |
| 1 | **Contrato Soroban `donation-manager`** | Escrow con resolutores de aprobación/liberación; `stellar contract build` (WASM) + `cargo test`; Stellar CLI 30.0.1. | Pieza on-chain central: donaciones + custodia auditables. |
| 2 | **API NestJS desacoplada** | Escrow, donaciones, custodia e identidad (Auth.js v5 GitHub/Google). Lógica de DB/escrow en el API, no en web. | Evita duplicación de dominio y habilita security bounds en backend. |
| 3 | **Frontend Next.js** | Tokens SSOT (`design/tokens.json` → Holocron + MUI), atomic design, Storybook, `/campanas` y transparencia. | UI consistente, testeable y lista para público. |

**Out-of-Scope (explícitamente excluido):** producción en mainnet, pagos fiat
(Supabase/Neon solo de respaldo), video/marketing, soporte multi-idioma.

### 4.2 Deliverable-Aligned Budget Request

| Monto solicitado | Justificación |
| --- | --- |
| (a proponer; tope $5,000) | Desarrollo de contratos Soroban, API y frontend; infraestructura de CI/Stellar testnet; documentación y evidencia. |

## 5. 30-Day Execution Plan & Timeline

| Semana | Trabajo planificado | Salida esperada |
| --- | --- | --- |
| 1 | Contrato `donation-manager` + escrow; bootstrap monorepo; tokens SSOT grayscale. | WASM compilado + pruebas de contrato; `design/tokens.json` SSOT. |
| 2 | API NestJS: escrow/donaciones/custodia/identidad; desacoplar web→API. | API con health + rutas mapeadas; tests de servicio. |
| 3 | Frontend Next.js + MUI + atomic design; Storybook; `/campanas` + transparencia. | UI navegable; stories validadas por taxonomía pillar-first. |
| 4 | Integración end-to-end testnet; CI verde (TypeScript/Storybook/contracts); documentación Diátaxis + hallazgos. | Evidencia completa; lista para entregar. |

## 6. Evidence of Completion

### 6.1 Planned Evidence

| Deliverable | Tipo de evidencia | Descripción |
| --- | --- | --- |
| 1 | Repo + WASM + prueba de contrato | `contracts/donation-manager/` con `stellar contract build` (WASM) y `cargo test`. |
| 2 | API + tests | `apps/api/src/**` con `nest build` y Vitest; `/v1/health`. |
| 3 | Frontend + Storybook | `apps/web` (Next.js), `build-storybook`, preview Vercel. |

### 6.2 Verification Checklist (para el Ambassador)

| Deliverable | Evidencia presente | Parcial | Ausente | Comentarios |
| --- | :---: | :---: | :---: | --- |
| 1 | ☐ | ☐ | ☐ | |
| 2 | ☐ | ☐ | ☐ | |
| 3 | ☐ | ☐ | ☐ | |

## 7. Next-Step Alignment

Tras este Instaward, el siguiente paso más probable es:

☐ Aplicar a SCF Build Award
☐ Continuar desarrollo independiente
☐ Aplicar a un Instaward de seguimiento (si es elegible)
☐ Buscar otro apoyo del ecosistema
☐ Otro: despliegue en mainnet + onboarding de organizaciones

## 8. Instawards Constraints Acknowledgement

☐ Este alcance se completará en **30 días o menos**.
☐ Instawards apoyan ejecución, no exploración abierta.
☐ Un proyecto puede recibir **como máximo dos Instawards de seguimiento**.
☐ Cada Instaward está limitado a **$5,000**.
☐ El financiamiento total de Instawards no puede superar **$15,000**.

## 9. Submission Confirmation

Una vez finalizado, este Statement of Work será enviado por el Ambassador Chapter Lead
vía el formulario de envío de Instawards en Airtable para revisión y aprobación.
