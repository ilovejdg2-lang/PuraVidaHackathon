---
rendering: static
title: Experimento MVP
description: Selector de tipo MVP + diseño — se completa tras validar la solución (Fase 8).
status: skeleton
skill: solution-design
phase: 2
---

# Experimento MVP — Humanitarian Platform

> **Estado: esqueleto listo.** Se completa tras la Fase 7 (entrevista de solución validada).
> Sigue el template canónico `mvp-type-selector.md` (6 tipos) + `experimento-mvp.md`.

---

## Paso 1 — Supuesto principal a validar

- [ ] **A. Disposición a pagar** — ¿ONG/donantes pondrán dinero (fee/proveedor)?
- [ ] **B. Interés y engagement** — ¿se registra audiencia?
- [ ] **C. Logística/operación** — ¿podemos ejecutar el flujo necesidad→evidencia→liberación?
- [ ] **D. Comportamiento real en uso** — ¿cómo se comportan con el producto?
- [ ] **E. Priorización de features** — ¿qué feature es la más crítica?
- [ ] **F. Demanda con canales existentes** — ¿alguien paga por algo similar hoy?

---

## Paso 2 — Contexto

- **Restricción principal:** [ ] Tiempo [ ] Dinero [ ] Habilidad técnica [ ] Acceso a mercado
- **¿Construcción significativa?** [ ] Sí (meses de dev) [ ] No, puedo fingir/mockup
- **¿Audiencia previa?** [ ] Sí, N+ personas [ ] No, parto de cero
- **¿Confianza crítica antes de pagar?** [ ] Muy crítica (finanzas/legal) [ ] Media [ ] Baja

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

**Tipo de MVP seleccionado:** `[...]`

**Razón principal:**
```
[Atar al supuesto principal + restricciones]
```

**Lo que NO aprenderás con este MVP (blind spots):**
```
[Documentar para no sorprenderte]
```

**Combinación si aplica:** `[Audience Building → Pre-Order, etc.]`

---

## Paso 5 — Criterios de éxito (definir ANTES de lanzar)

| Métrica | Umbral VALIDA | Umbral INVALIDA | Cómo se mide |
| --- | --- | --- | --- |
| `[...]` | ≥ `[...]` | < `[...]` | `[...]` |
| `[...]` | ≥ `[...]` | < `[...]` | `[...]` |

> Regla crítica: definir umbrales ANTES de lanzar (defensa contra confirmation bias).

---

## Paso 6 — Timeline y recursos

- **Duración:** `[N semanas]`
- **Budget:** `[$X]`
- **Equipo:** `[quién hace qué]`
- **Go/No-Go decision date:** `[YYYY-MM-DD]`
- **Earlyvangelists target:** `[de Fase 7]`

---

## Alcance mínimo (borrador inicial — a refinar)

1. Página de evento tras validación de emergencia.
2. Reportes de daños/necesidades.
3. Albergues/ONG verificadas: inventario + solicitudes.
4. Mapa de zonas/necesidades.
5. Estados de necesidad (6 estados).
6. Aporte a necesidad concreta + pago a proveedor aprobado.
7. Stellar + Trustless Work + Cavos.
8. Evidencia de entrega + aprobación.

**Fuera de MVP:** sustituir autoridades/sistemas humanitarios; multi-país día 1.
