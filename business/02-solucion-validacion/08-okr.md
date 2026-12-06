---
rendering: static
title: OKR y resultados clave
description: Objetivos y resultados clave del proyecto Humanitarian Platform por fase, con criterios SMART.
status: draft
skill: business-brain
phase: 2
focus: okr
---

# OKR y resultados clave — versión SMART

> Ronda 5 del Lean BMC. Cada Resultado Clave (KR) cumple **SMART**: **S**pecific, **M**easurable, **A**chievable, **R**elevant, **T**ime-bound. Cada KR tiene **baseline** (desde dónde partimos), **meta** (a dónde vamos), **dueño** y **fecha límite**.

## Convención

| Campo | Regla |
| --- | --- |
| Baseline | Medida del estado actual (dato real, no supuesto) |
| Meta | Número concreto y fecha límite |
| Dueño | Una persona (no un equipo genérico) |
| Timeline | Fecha explícita; si cambia, se actualiza el KR |

> Nota de fechas: hoy es 2026-12-06. El hackathon culmina alrededor de 2026-12-20 (demo/pitch). Las fechas exactas de fase se confirmarán con el equipo y se actualizan en el KPI.

---

## Fase 0 — Hackathon (2026-12-06 → 2026-12-20)

### O1 — Demostrar la trazabilidad verificada con un MVP funcional

**KR1.1 — Aportes de prueba confirmados on-chain**
- Baseline: 0 aportes reales en testnet verificados en servidor
- Meta: ≥ 20 aportes confirmados con hash visible al **2026-12-15**
- Métrica: conteo de `campaign_contributions` con hash de ledger
- Dueño: a definir (backend)

**KR1.2 — Modelo de 6 estados visible por necesidad**
- Baseline: estados implementados en código (PR #31), sin validar en demo
- Meta: 100% de las necesidades de las campañas demo muestran su estado de ciclo de vida al **2026-12-18**
- Métrica: campañas demo / necesidades con `lifecycleStatus` público
- Dueño: a definir (web)

**KR1.3 — Instrumentación de producto activa**
- Baseline: sin telemetría (PostHog no instalado)
- Meta: ≥ 8 de los eventos clave definidos capturados con datos reales al **2026-12-18**
- Métrica: eventos distintos en PostHog
- Dueño: a definir (web/analytics)

**KR1.4 — Demo de extremo a extremo grabada**
- Baseline: sin demo end-to-end formal
- Meta: 1 video/demo funcional (aportar → evidencia → liberación) listo para el pitch al **2026-12-20**
- Métrica: entregable (sí/no) con checklist
- Dueño: a definir (producto)

### O2 — Blindar la base técnica

**KR2.1 — Calidad continua verde**
- Baseline: typecheck/lint/build funcionan en `dev`
- Meta: 100% de los PRs que entran a `dev` pasan typecheck/lint/build en CI al **2026-12-20**
- Métrica: tasa de PRs con CI verde
- Dueño: a definir (eng)

**KR2.2 — Pruebas automatizadas con cobertura core**
- Baseline: tests existentes (shared 125, api 237, web 28)
- Meta: agregar ≥ 15 casos nuevos en el flujo crítico (custodia + estados) al **2026-12-18**
- Métrica: casos de test añadidos y verdes
- Dueño: a definir (eng)

> **Nota de Achievable:** el contrato Soroban real (issue #2) hoy es plantilla; prometer su despliegue en testnet dentro del hackathon **no es realista** dado el estado actual y el foco en brechas. Por eso NO está en O2 del hackathon; pasa a Fase 1 como aspiracional condicionado.

---

## Fase 1 — Validación post-hackathon (2026-12-20 → 2027-03-31)

### O3 — Validar ajuste (fit) y disposición a pagar

**KR3.1 — Organizaciones reales activas**
- Baseline: 0 organizaciones externas usando la plataforma
- Meta: ≥ 3 ONG activas (≥ 1 campaña c/u) al **2027-03-31**
- Métrica: `organizations` con estado verified y campaña activa
- Dueño: a definir (producto/GTM)

**KR3.2 — Disposición a pagar el fee probada**
- Baseline: hipótesis sin validar
- Meta: ≥ 1 red/ONG que acepte probar el fee en una propuesta firmada al **2027-03-31**
- Métrica: acuerdo/propuesta firmada
- Dueño: a definir (fundador)

**KR3.3 — Contrato Soroban real desplegado (aspiracional)**
- Baseline: plantilla `hello` sin lógica
- Meta: contrato con raise + escrow por hitos desplegado en testnet al **2027-03-31**, condicionado a conseguir recursos/auditoría
- Métrica: despliegue verificado en testnet
- Dueño: a definir (contracts)

### O4 — Expandir ecosistema y confianza

**KR4.1 — Alianzas con partners**
- Baseline: Cavos/Trustless Work integrados en código; sin acuerdos formales
- Meta: ≥ 2 acuerdos formales (Cavos, Trustless Work, o redes) al **2027-03-31**
- Métrica: acuerdos firmados
- Dueño: a definir (fundador)

**KR4.2 — Organizaciones verificadas**
- Baseline: flujo de verificación implementado sin volumen
- Meta: ≥ 10 organizaciones con estado `verified` al **2027-03-31**
- Métrica: conteo en BD
- Dueño: a definir (producto)

**KR4.3 — Dashboard de KPI en vivo**
- Baseline: sin dashboard
- Meta: 1 dashboard público con NSM + AARRR + costo por operación al **2027-03-31**
- Métrica: entregable vivo (URL)
- Dueño: a definir (analytics)

---

## Fase 2 — Crecimiento (2027-04-01 → 2027-09-30)

### O5 — Escalar de forma sostenible

**KR5.1 — North Star: aportes liberados con evidencia**
- Baseline: a medir en fase 1
- Meta: ≥ 100 aportes liberados/mes al **2027-09-30**
- Métrica: conteo mensual (NSM)
- Dueño: a definir (producto)

**KR5.2 — Unidad económica positiva**
- Baseline: a validar en fase 1
- Meta: ingreso por aporte > costo variable por aporte durante 3 meses consecutivos al **2027-09-30**
- Métrica: margen bruto por aporte
- Dueño: a definir (finanzas/producto)

**KR5.3 — Retención de donantes T+30**
- Baseline: a medir en fase 1
- Meta: ≥ 30% de donantes regresan a aportar en 30 días al **2027-09-30**
- Métrica: retención cohorte T+30
- Dueño: a definir (producto)

---

## Priorización para el equipo (hackathon)

Orden según gap analysis y estado real (2026-12-06):

1. **Verificar PR #34** (pago proveedor opción 1) y **PR #31** (estados) — cierra 2 de las 3 brechas activas.
2. **Instrumentar métricas (KR1.3)** — habilita medir el resto.
3. **Entrevistas de solución** (ronda 6) — valida modelo.
4. **Contrato Soroban real** — pasa a fase 1 (aspiracional), no al hackathon.

---

## Gobernanza

- Revisar KRs **quincenal** en hackathon, luego **mensual**.
- Si un KR no mejora dos revisiones seguidas → **Jidoka**: parar e investigar antes de sumar trabajo.
- Cada KR tiene un solo dueño; sin dueño no entra al tablero.
- Al cambiar fechas/alcance, actualizar el KR (no acumular versiones viejas).
