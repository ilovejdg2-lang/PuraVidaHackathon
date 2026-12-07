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
| **Problema** | Las organizaciones humanitarias no tienen una vía auditable y de bajo costo para demostrar qué pasó con el dinero recaudado **después** de una campaña de crowdfunding. Hoy no hay forma verificable de mostrar la cadena completa: fondos en custodia → evidencia de entrega → desembolso liberado on-chain a un destinatario (beneficiario o proveedor aprobado). Sin eso, la confianza del donante y el compliance siguen dependiendo de promesas off-chain. |
| **Objetivo (30 días)** | **Demostrar, de extremo a extremo y verificable en Stellar testnet, el ciclo de desembolso posterior a una campaña de crowdfunding**: recaudación on-chain a escrow → evidencia de entrega → aprobación multi-firmante → liberación on-chain con hash auditable (a beneficiario o proveedor aprobado). Acompañado de una API NestJS desacoplada (lógica de DB/escrow en el API, no en web), un frontend Next.js con sistema de diseño SSOT y Storybook, y CI en Stellar testnet. |
| **Por qué ahora** | Es el punto de prueba que desbloquea confianza y el SCF Build Award: la trazabilidad del **desembolso** post-campaña, no solo la recaudación. |

## 4. Scope of Work (30-Day Deliverables)

### 4.1 In-Scope Deliverables

| # | Deliverable | Descripción | Por qué importa |
| --- | --- | --- | --- |
| 1 | **Demostración del desembolso post-crowdfunding (on-chain)** | Flujo completo de desembolso en Stellar testnet: fondos en custodia, evidencia de entrega (imágenes/PDF con hash de integridad) vinculada a la solicitud, aprobación multi-firmante independiente y liberación on-chain al beneficiario o proveedor aprobado. Implementado en el módulo de custodia de la API (`apps/api/src/custody/`) + integración Trustless Work, con pruebas BDD (Given/When/Then). | Es el **diferenciador**: los fondos se liberan solo contra entrega evidenciada y aprobación independiente, no contra promesas. El escrow es el medio, la evidencia es el producto. |
| 2 | **API NestJS desacoplada** | Transparencia pública (recaudación, custodia, desembolsos, evidencias), identidad (Auth.js v5 GitHub/Google) y custodia. Sin secretos de desembolso en el navegador. | Separa dominio/seguridad del frontend y habilita la auditoría. |
| 3 | **Frontend Next.js + Storybook** | Tokens SSOT (`design/tokens.json` → Holocron + MUI), atomic design, `/campanas`, transparencia y vista de custodia/desembolso. | UI consistente, testeable y lista para el público. |

**Anclaje a moats sostenibles (Cummings):** el entregable 1 es la base para los
moats **Workflow** (coordinación misión-crítico), **Regulatory** (trazabilidad
on-chain auditable), **Data** (datos propietarios de operaciones humanitarias) y
**Network** (efectos de red multi-lado). El escrow es el medio; la evidencia del
desembolso es el producto y la defensa.

**Out-of-Scope (explícitamente excluido):** producción en mainnet, pagos fiat
(Supabase/Neon solo de respaldo), video/marketing, soporte multi-idioma.

**Nota de veracidad técnica:** el escrow operativo del demo corre sobre **Trustless Work
(Stellar testnet)** vía el módulo de custodia de la API. El crate Soroban
`contracts/donation-manager` es hoy un template placeholder; migrar el escrow a un
contrato Soroban propio excede el alcance de 30 días del Instaward y es candidato a
SCF Build Award. Este SOW no declara esa migración como entregada.

### 4.2 Deliverable-Aligned Budget Request

| Monto solicitado | Justificación |
| --- | --- |
| **US$ 4,500** (confirmado; tope $5,000) | 5 builders × 30 días. Cubre: desarrollo e integración del flujo de custodia/desembolso on-chain (escrow + liberación), API NestJS, frontend Next.js + Storybook, tokens SSOT, CI en Stellar testnet, y documentación de evidencia/Diátaxis. |

## 5. 30-Day Execution Plan & Timeline

| Semana | Trabajo planificado | Salida esperada |
| --- | --- | --- |
| 1 | Bootstrap monorepo; tokens SSOT; esqueleto de escrow de campaña + API de custodia (deploy/reconcile). | `design/tokens.json` SSOT; rutas de escrow de la API con tests. |
| 2 | Flujo de desembolso on-chain: solicitud (earmark de proveedor), aprobación multi-firmante, preparación/firma, liberación y reconcile. | Desembolso liberado en testnet con hash verificable; tests BDD. |
| 3 | Frontend: `/campanas`, transparencia y vista de custodia/desembolso; Storybook; MUI + tokens SSOT. | UI navegable; stories validadas por taxonomía pillar-first. |
| 4 | Integración end-to-end testnet; CI verde (TypeScript/Storybook/contracts); resumen público de desembolsos; documentación Diátaxis + hallazgos + SOW final. | Evidencia completa; lista para entregar. |

## 6. Evidence of Completion

### 6.1 Planned Evidence

| Deliverable | Tipo de evidencia | Descripción |
| --- | --- | --- |
| 1 | Demo on-chain + tx hashes | Campaña con escrow en testnet: solicitud → aprobación multi-firmante → liberación on-chain; enlaces explorador Stellar/Trustless Work de cada transacción (deploy, approve, release) + earmark de proveedor aprobado. |
| 2 | API + tests | `apps/api/src/**` con `nest build` y Vitest (incluye spec de custodia/transparencia); `/v1/health`. |
| 3 | Frontend + Storybook | `apps/web` (Next.js), `build-storybook`, preview Vercel. |

### 6.2 Verification Checklist (para el Ambassador)

| Deliverable | Evidencia presente | Parcial | Ausente | Comentarios |
| --- | :---: | :---: | :---: | --- |
| 1 | ☐ | ☒ | ☐ | Código + tests BDD del flujo (deploy/approve/release) entregados; demo en vivo + tx hashes bloqueados por credencial Trustless Work inválida (`AUTH_INVALID_CREDENTIAL`). Ver nota abajo. |
| 2 | ☒ | ☐ | ☐ | API + Vitest 247/247 verdes. |
| 3 | ☒ | ☐ | ☐ | `apps/web` + Storybook + preview Vercel. |

**Nota (204able-12-07):** el entregable 1 está **Parcial**. La implementación del
flujo de desembolso (escrow multi-firmante, earmark, liberación) existe y tiene
pruebas, pero la demo en vivo y la captura de tx hashes requieren una API key de
Trustless Work que hoy devuelve `AUTH_INVALID_CREDENTIAL` (regenerada, rol
`ESCROW_MANAGER`). Se escaló a soporte. Hasta que se resuelva, la verificación
de extremo a extremo en testnet no puede completarse.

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
