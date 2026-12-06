---
rendering: static
title: Entrevista de la solución
description: Instrumento completo ejecutable con Commitment Ladder — se aplica tras validar el problema (Fase 7).
status: ready
skill: solution-design, customer-interview-system
phase: 2
---

# Entrevista de la Solución — Humanitarian Platform

> **Estado: instrumento listo para ejecutar.** Sigue el template canónico `_templates/entrevista-solucion.md`
> con **Commitment Ladder**. Las secciones de datos (respuestas, patrón, veredicto) se completan
> **después** de ejecutar las entrevistas — no se inventan.
> Pre-requisito: validar el problema (entrevista del problema) y tener la demo/MVP disponible.

**Problema que resolvemos:** en una emergencia, los albergues/ONG coordinan necesidades y
entregas sin registro confiable de qué falta y a dónde fue cada aporte; los donantes no ven
si su dinero llegó a lo que hacía falta.

**Solución candidata (Humanitarian Platform):** plataforma que coordina necesidad → aporte →
evidencia → liberación con trazabilidad on-chain (Stellar) y escrow por hitos (Trustless Work);
pago a proveedor aprobado; estados visibles por necesidad.

---

## 0. Reglas de conducción (customer-interview-system — no negociables)

- **Presente, no futuro**: nunca "¿usarías...?" → siempre "¿cómo lo hacés hoy?".
- **Zero leading questions**: nunca "¿no te parece mejor...?".
- **60s de silencio** tras la primera pregunta.
- **NO vender**: observar reacción natural a la demo.
- **Features → Problems**: si sugiere una feature, redirigir a cuándo/cómo la usaría.
- **Emoción = priorización**: marcar 🔥 donde haya más energía.
- **Other people**: al detectar patrón, desafiar: "Otras personas prefieren X — ¿cómo te comparás?".

---

## 1. Bienvenida (~1 min)

> "Con esta entrevista pretendemos validar nuestra solución a la coordinación de ayuda y la
> verificación de aportes en emergencias. Es una plataforma que conecta necesidades de
> albergues/comunidades con donantes y proveedores, con trazabilidad del aporte. No vendo nada."

**Producto:** [Insertar imagen/mockup/enlace a demo al momento de la entrevista]

---

## 2. Explicar el Problema (validar perfil)

#### Filtro cuantitativo

<details>
<summary><strong>¿En qué rol coordinás/participás en la ayuda humanitaria?</strong> <em>Selección Única</em></summary>

_____Operador de albergue / ONG
_____Donante (persona/empresa)
_____Proveedor local
_____Autoridad / gobierno
</details>

<details>
<summary><strong>¿Cuánto invertís por mes (tiempo o dinero) en coordinar/verificar ayuda?</strong> <em>Selección Única</em></summary>

_____Casi nada (solo tiempo personal)
_____Pocas horas
_____Varias horas
_____Días completos
_____Contratamos personal/dinero
</details>

#### Validación cualitativa

- ¿Has tenido problemas para saber qué falta o a dónde fue un aporte?
- ¿Has intentado resolverlo de alguna manera en el pasado?
- ¿Has logrado resolverlo con éxito por un período prolongado?
- ¿Cómo lo has intentado resolver?

---

## 3. Demostración del Producto

**Así funciona Humanitarian Platform:** [Insertar demo — NO vender, observar reacción natural]

**Generadores de Ganancias (Gain Creators):**
- Saber qué falta en tiempo real por necesidad
- Ver el estado de cada necesidad (pendiente → entregada)
- Pago directo a proveedor aprobado con registro

**Analgésicos (Pain Relievers):**
- Evitar duplicaciones y desvíos
- Verificar a dónde va cada aporte (trazabilidad on-chain)
- Reducir tiempo de coordinación ad-hoc (WhatsApp/Excel)

### Reacción del Entrevistado
```
[Anotar reacción espontánea — lenguaje corporal, comentarios, preguntas]
```

### Preguntas Espontáneas
```
[Anotar preguntas que hizo sin pedirlas — indican interés o confusión]
```

---

## 4. Validar Esfuerzo y Priorización de Features

#### Cualitativas

- ¿Tendrías esto en tu operación diaria? ¿Por qué?
- ¿Qué es lo que más te llamó la atención?
- ¿Hay algo que esperabas ver y no encontraste?
- ¿Hay algo que te parece innecesario o que sobra?
- ¿Qué esfuerzo extra necesitarías (entrenamiento, configuración, disponibilidad)?

#### Priorización de features

<details>
<summary><strong>De lo que viste, ¿qué considerás esencial?</strong> <em>Selección Múltiple</em></summary>

- [ ] Estados visibles por necesidad
- [ ] Evidencia y trazabilidad del aporte
- [ ] Pago directo a proveedor aprobado
- [ ] Mapa de necesidades
- [ ] Otro: ___
</details>

#### Pricing — método Van Westendorp (PSM completo)

> El **Price Sensitivity Meter (PSM)** usa **4 anclajes** del entrevistado. Con la intersección
> de las curvas acumuladas se obtienen el **punto de precio óptimo (OPP)** y el **rango de
> precios aceptable**. Responder en **número** (₡ o % de fee según la opción de referencia).

**Definir la unidad de referencia ANTES de preguntar** (elegir una según el segmento):
- Segmento ONG/operador: **fee como % por aporte canalizado** (p.ej. "2% del aporte").
- Segmento donante: **costo por transacción/red** (p.ej. "0.0001 XLM ≈ centavos").
- Segmento autoridad/gobierno: **plan mensual B2B** (p.ej. "$150/mes").

**Las 4 preguntas PSM (redacción estándar):**

<details>
<summary><strong>P1 — ¿A qué precio considerarías que esto es tan caro que NO lo comprarías?</strong> <em>Número</em></summary>

₡_______ (o % fee: _______%)
</details>

<details>
<summary><strong>P2 — ¿A qué precio considerarías que esto es TAN BARATO que dudarías de su calidad?</strong> <em>Número</em></summary>

₡_______ (o % fee: _______%)
</details>

<details>
<summary><strong>P3 — ¿A qué precio empezaría a ser CARO, pero AÚN lo comprarías?</strong> <em>Número</em></summary>

₡_______ (o % fee: _______%)
</details>

<details>
<summary><strong>P4 — ¿A qué precio lo considerarías una GANGA (un muy buen precio)?</strong> <em>Número</em></summary>

₡_______ (o % fee: _______%)
</details>

**Modelo de referencia (para contextualizar, no para leer como pregunta):**
- Opción 1: fee 0% (costo de red lo asume el donante).
- Opción 2: fee 1–3% sobre aportes canalizados.
- Opción 3: plan B2B mensual ($100–200/mes).

<details>
<summary><strong>¿Cuál modelo de precio preferís (independiente del monto)?</strong> <em>Selección Única</em></summary>

_____Opción 1: fee 0%
_____Opción 2: fee 1–3%
_____Opción 3: B2B mensual
_____Ninguna — precio demasiado alto
</details>

> **Nota de análisis (cuando haya datos):** acumular las 4 respuestas de todas las entrevistas,
> graficar las curvas de no-compra (P1) y de duda-de-calidad (P2); su **intersección** = OPP.
> La intersección de P3 (caro-pero-compra) y P4 (ganga) delimita el **rango de precios aceptable**.
> Si la dispersión es alta, segmentar por rol (ONG vs donante vs autoridad).

---

## 5. Comparación con Alternativas

- ¿Cómo se compara esto con WhatsApp/Excel/tu sistema actual?
- ¿En qué es mejor? ¿En qué es peor?
- ¿Qué tendría que tener para que dejaras de usar tu solución actual?

<details>
<summary><strong>Comparado con tu solución actual, ¿cómo calificarías este producto?</strong> <em>Escala 1-5</em></summary>

_____1 (Mucho peor) _____2 _____3 (Igual) _____4 _____5 (Mucho mejor)
</details>

---

## 6. Enganche — Commitment Ladder

Registrar el nivel de compromiso REAL obtenido (no el verbal aspiracional):

<details>
<summary><strong>Nivel de compromiso (marcar el más alto logrado):</strong></summary>

- [ ] **Verbal**: "Sí, me interesa" (baja señal)
- [ ] **Tiempo**: acordó siguiente reunión/demo (media)
- [ ] **Reputación**: refirió a otras personas (alta)
- [ ] **Financiero**: pre-pagó / se registró / firmó intención (máxima)
</details>

### Captura de contacto + earlyvangelist

| # | Nombre | Correo | Nivel de compromiso | ¿Earlyvangelist? |
| --- | --- | --- | --- | --- |
| 1 | | | Verbal / Tiempo / Reputación / Financiero | Sí / No |

> **Earlyvangelist:** cumple los criterios del scorecard (problema real + invirtió + sin bloqueo)
> y mostró compromiso ≥ Reputación. Son el target del MVP (Fase 8).

---

## 7. Hallazgos (completar tras entrevistas)

### Resumen por entrevista

| Dimensión | Resultado | Señal |
| --- | --- | --- |
| Problema confirmado | Sí/No/Parcial | 🟢/🟡/🔴 |
| Solución entendida | Sí/No/Parcial | 🟢/🟡/🔴 |
| Features prioritarias claras | Sí/No | 🟢/🔴 |
| Disposición a pagar | Sí/No/Condicional | 🟢/🟡/🔴 |
| Compromiso | Verbal/Tiempo/Reputación/Financiero | 🟡/🟢/🟢/🟢 |

### Aprendizajes clave
1. `[...]` 2. `[...]` 3. `[...]`

### Ajustes sugeridos a la solución
1. `[...]` 2. `[...]`

---

## 8. Veredicto y scorecard

Tras ≥5 entrevistas de solución, evaluar con [`15a-scorecard-validacion-hipotesis.md`](./15a-scorecard-validacion-hipotesis):
- **VALIDADA** (≥70% de los 4 criterios) → avanzar a Fase 8 (MVP) con earlyvangelists target.
- **PARCIALMENTE VALIDADA** (40–69%) → refinar ICP/hipótesis + re-validar (≥5 más).
- **INVALIDADA** (&lt;40%) → pivot: volver a Lluvia de Supuestos.
- **INDETERMINADA** (N&lt;5) → más entrevistas.
