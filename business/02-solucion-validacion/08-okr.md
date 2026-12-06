---
rendering: static
title: OKR y resultados clave
description: Objetivos y resultados clave del proyecto Humanitarian Platform por fase (hackathon y post-lanzamiento).
status: draft
skill: business-brain
phase: 2
focus: okr
---

# OKR y resultados clave

> Ronda 5 del Lean BMC. Los OKR traducen la estrategia en objetivos medibles. Cada resultado clave debe **verificarse con datos reales** (de la app, el ledger o encuestas) y tener **dueño**.

## Marco y cadencia

| Componente | Regla |
| --- | --- |
| Objetivo (O) | Ambigio pero motivador; describe el destino. |
| Resultado clave (KR) | Medible, con meta numérica y fecha. |
| Cadencia | Revisar quincenal en hackathon; después mensual. |
| Dueños | Asignar cada KR a una persona. |

## Fase 0 — Hackathon (6–12 semanas)

> Objetivo de la fase: **demostrar la propuesta de valor con un MVP funcional y evidencia real**, sin gastar fuera del presupuesto (premio ~$5k Instaward).

**O1 — Entregar un MVP que pruebe la trazabilidad verificada.**

| KR | Meta | Verificación |
| --- | --- | --- |
| KR1.1 | Aportes de prueba en testnet con hash visible | ≥ 20 aportes reales |
| KR1.2 | Campañas con los 6 estados por necesidad | 100% de campañas de demo |
| KR1.3 | Entrevistas de validación con stakeholders | ≥ 5 entrevistas registradas |
| KR1.4 | Demo en vivo en la presentación final | 1 demo funcional |

**O2 — Blindar la arquitectura y los contratos.**

| KR | Meta | Verificación |
| --- | --- | --- |
| KR2.1 | Typecheck/lint/build verdes | CI verde continuo |
| KR2.2 | Contrato Soroban real (reemplazar plantilla `hello`) | desplegado en testnet |
| KR2.3 | Tests automáticos (shared/api/web/contracts) | ≥ 80% cobertura crítica |

## Fase 1 — Validación post-hackathon (meses 2–6)

**O3 — Validar el ajuste (fit) y la disposición a pagar.**

| KR | Meta | Verificación |
| --- | --- | --- |
| KR3.1 | Organizaciones reales usando la plataforma | ≥ 3 ONG activas |
| KR3.2 | Disposición a pagar el fee validada | entrevista + propuesta a 1 red |
| KR3.3 | Confianza en la trazabilidad medida | encuesta (≥ 20 respuestas) |

**O4 — Expandir el ecosistema y la confianza.**

| KR | Meta | Verificación |
| --- | --- | --- |
| KR4.1 | Alianzas con partners (Cavos, Trustless Work, redes) | ≥ 2 acuerdos firmados |
| KR4.2 | Organizaciones verificadas | cel 10 |
| KR4.3 | KPI dashboard en vivo | dashboard público |

## Fase 2 — Crecimiento (meses 6–12)

**O5 — Escalar de forma sostenible.**

| KR | Meta | Verificación |
| --- | --- | --- |
| KR5.1 | Aportes liberados mensuales (NSM) | ≥ 100 |
| KR5.2 | Costo por aporte < fee cobrado | unidad económica positiva |
| KR5.3 | Retención de donantes T+30 | ≥ 30% |

## Priorización para el equipo (hackathon)

Lo urgente según el gap analysis y el estado real:

1. **Contrato Soroban real** (KR2.2) — hoy es plantilla; es el gap mayor.
2. **Pago a proveedor opción 1** (issue #28) — en curso en PR draft.
3. **Estados por necesidad** (issue #29) — ya en PR #31.
4. **Instrumentación de métricas** (PostHog) — deja el NSM medible desde el MVP.
5. **Entrevistas de solución** (ronda 6) — valida el modelo.

## Notas

- Punto OKR debe poder leerse con datos del dashboard (fase 2) o de la app (hackathon).
- Evitar KRs cualitativos sin métrica asociada.
- Revisar cada quincena y remarcar desviaciones (Jidoka: si una métrica no mejora, parar e investigar antes de agregar más trabajo).
