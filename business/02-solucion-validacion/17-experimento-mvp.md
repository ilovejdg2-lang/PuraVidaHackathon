---
rendering: static
title: Experimento MVP
description: Selector de tipo MVP + diseño — borrador preliminar (se valida tras Fase 7).
status: draft
skill: solution-design
phase: 2
---

# Experimento MVP — Humanitarian Platform

> **Estado: borrador preliminar.** La selección de tipo y los umbrales son una **recomendación
> a confirmar** tras la Fase 7 (entrevista de solución validada). No se consideran definitivos
> hasta validar el problema y la solución. Sigue el template canónico `mvp-type-selector.md`
> (6 tipos) + `experimento-mvp.md`.

---

## Paso 1 — Supuesto principal a validar

> **Recomendación preliminar: C (Logística/operación) + A (Disposición a pagar).**
> El riesgo no es construir (ya tenemos el stack en el monorepo), sino que el flujo real
> necesidad→evidencia→liberación funcione en un contexto humanitario real y que alguien lo
> valore/pague. Se confirma con la Fase 7.

- [x] **C. Logística/operación** — ¿podemos ejecutar el flujo necesidad→evidencia→liberación con actores reales?
- [x] **A. Disposición a pagar** — ¿ONG/donantes valoran la trazabilidad lo suficiente como para adoptarla/pagarla?
- [ ] **B. Interés y engagement** — ¿se registra audiencia?
- [ ] **D. Comportamiento real en uso** — ¿cómo se comportan con el producto?
- [ ] **E. Priorización de features** — ¿qué feature es la más crítica?
- [ ] **F. Demanda con canales existentes** — ¿alguien paga por algo similar hoy?

---

## Paso 2 — Contexto

> **Recomendación preliminar (marcado):**

- **Restricción principal:** [x] Tiempo (hackathon) · [ ] Dinero · [ ] Habilidad técnica · [ ] Acceso a mercado
- **¿Construcción significativa?** [x] No, el stack ya está construido (web+api+stellar) — no hay que inventar mockups
- **¿Audiencia previa?** [ ] Sí · [x] No, partimos de cero (hay que reclutar ONG/donantes)
- **¿Confianza crítica antes de pagar?** [x] Muy crítica (manejo de fondos/ayuda humanitaria)

---

## Paso 3 — Catálogo (referencia rápida)

> **Cómo leer este catálogo:** es una *tabla de referencia* del framework *Lean Customer
> Development* (Alvarez, cap. 7). **No se rellena** — se lee para comparar los 6 tipos de MVP
> y justificar la decisión del Paso 4. "Valida" indica qué supuesto de negocio prueba ese tipo
> (el riesgo que elimina); "Inversión" es el costo relativo de montarlo. El tipo correcto
> depende de qué supuesto resulte más riesgoso según las entrevistas de la Fase 7.

| Tipo | Valida | Inversión |
| --- | --- | --- |
| Pre-Order | Disposición a pagar | Media |
| Audience Building | Interés/engagement | Baja |
| Concierge | Demanda + logística | Alta en tiempo |
| Wizard of Oz | Comportamiento real | Media |
| Single Use Case | Dirección/features | Media-baja |
| Other People's Product | Demanda con canales | Bajísima |

**Qué es cada tipo (breve):**
- **Pre-Order:** la gente paga/se compromete antes de que exista el producto → valida si sacan la tarjeta.
- **Audience Building:** construís audiencia (newsletter/comunidad) antes del producto → valida interés.
- **Concierge:** entregás el servicio manualmente, persona a persona → valida demanda + logística.
- **Wizard of Oz:** la interfaz parece completa pero el backend es manual → valida comportamiento real.
- **Single Use Case:** lanzás UNA funcionalidad bien hecha, no el producto completo → valida dirección/features.
- **Other People's Product:** usás un producto existente para probar demanda, sin construir lo propio → valida demanda con canales.

---

## Paso 4 — Decisión

**Tipo de MVP seleccionado:** **Concierge MVP + Single Use Case** (secuencia)

**Razón principal:**
```
El mayor riesgo es la OPERACIÓN real (supuesto C): ¿podemos ejecutar el flujo
necesidad → evidencia → liberación con una ONG real, en un contexto humanitario?
Ya tenemos el stack construido, así que no hace falta construir más: hay que
EJECUTARLO a mano con una ONG piloto (Concierge) para validar logística y
disposición a pagar. Además, enfocamos en UN caso de uso (transparencia + estados
por necesidad) para no dispersarnos (Single Use Case). Encaja con: tiempo limitado
(hackathon), confianza crítica (fondos), y stack ya listo.
```

**Lo que NO aprenderás con este MVP (blind spots):**
```
No nos dirá si el producto escala (un Concierge manual no escala) ni si habrá
demanda masiva sin esfuerzo de venta. Tampoco validará la disposición a pagar a
escala (solo con 1-2 ONG). Eso queda para fases posteriores y está bien no
aprenderlo ahora.
```

**Combinación si aplica:** `Concierge (piloto manual con 1-2 ONG) → Single Use Case (solo transparencia/estados) → Pre-Order (si la Fase 7 muestra disposición a pagar)`

---

## Paso 5 — Criterios de éxito (definir ANTES de lanzar)

> **Recomendación preliminar (ajustar tras Fase 7).**

| Métrica | Umbral VALIDA | Umbral INVALIDA | Cómo se mide |
| --- | --- | --- | --- |
| ONG que completa el piloto de extremo a extremo (necesidad → evidencia → liberación) | ≥ 1 ONG real completa el flujo | 0 ONG completan | checklist de piloto |
| ONG que pide repetir/usar de nuevo (compromiso ≥ Tiempo) | Sí en ≥1 ONG | Ninguna lo pide | Commitment Ladder (Fase 7/6) |
| Disposición a pagar (fee 1-3% o B2B) | ≥1 ONG acepta probar el fee | Ninguna acepta | propuesta firmada / intención |
| Uso de transparencia (vistas `transparencia_view` + `escrow_view`) | ≥ 10 vistas reales | < 5 | PostHog |

> Regla crítica: definir umbrales ANTES de lanzar (defensa contra confirmation bias).

---

## Paso 6 — Timeline y recursos

> **Recomendación preliminar (ajustar con el equipo).**

- **Duración:** 2–3 semanas (piloto con 1–2 ONG).
- **Budget:** ~$0–200 (tiers gratuitos + almacenamiento menor; ver `13-estructura-de-costos`).
- **Equipo:** 1 persona orquesta el piloto (Concierge), 1 persona hace el seguimiento técnico (correcciones), 1 en medición/PostHog.
- **Go/No-Go decision date:** `2026-12-31` (post-hackathon, tras Fase 7).
- **Earlyvangelists target:** de la Fase 7 (véase scorecard).

---

## Alcance mínimo (borrador inicial — a refinar)

> Dado el enfoque **Single Use Case**, el alcance piloto se concentra en **estados por necesidad
> + evidencia + transparencia** (casos 5, 6, 8). El resto es deseable pero no bloqueante para el
> primer piloto.

1. Página de evento tras validación de emergencia.
2. Reportes de daños/necesidades.
3. Albergues/ONG verificadas: inventario + solicitudes.
4. Mapa de zonas/necesidades.
5. **Estados de necesidad (6 estados)** — *caso de uso piloto*.
6. **Aporte a necesidad concreta + pago a proveedor aprobado** — *caso de uso piloto*.
7. Stellar + Trustless Work + Cavos.
8. **Evidencia de entrega + aprobación** — *caso de uso piloto*.

**Fuera de MVP:** sustituir autoridades/sistemas humanitarios; multi-país día 1; escalar sin validar.
