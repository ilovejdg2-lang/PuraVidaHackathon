---
rendering: static
title: Entrevista de la solución
description: Guía estructurada con Commitment Ladder — se completa tras ejecutar las entrevistas de solución (Fase 7).
status: skeleton
skill: solution-design, customer-interview-system
phase: 2
---

# Entrevista de la Solución — Humanitarian Platform

> **Estado: esqueleto listo.** Se completa con datos reales tras ejecutar las entrevistas de
> solución (después de validar el problema). Sigue el template canónico
> `_templates/entrevista-solucion.md` con **Commitment Ladder**.

**Problema que resolvemos:** en una emergencia, los albergues/ONG coordinan necesidades y
entregas sin registro confiable de qué falta y a dónde fue cada aporte; los donantes no ven
si su dinero llegó a lo que hacía falta.

**Solución candidata (Humanitarian Platform):** plataforma que coordina necesidad → aporte →
evidencia → liberación con trazabilidad on-chain (Stellar) y escrow por hitos (Trustless Work);
pago a proveedor aprobado; estados visibles por necesidad.

---

## 1. Bienvenida

> "Con esta entrevista pretendemos validar nuestra solución a la coordinación de ayuda y la
> verificación de aportes en emergencias. Es una plataforma que conecta necesidades de
> albergues/comunidades con donantes y proveedores, con trazabilidad del aporte."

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

- ¿Tendrías esto en tu operación diaria? ¿Por qué?
- ¿Qué es lo que más te llamó la atención?
- ¿Hay algo que esperabas ver y no encontraste?
- ¿Hay algo que te parece innecesario o que sobra?
- ¿Qué esfuerzo extra necesitarías (entrenamiento, configuración, disponibilidad)?

<details>
<summary><strong>De lo que viste, ¿qué considerás esencial?</strong> <em>Selección Múltiple</em></summary>

- [ ] Estados visibles por necesidad
- [ ] Evidencia y trazabilidad del aporte
- [ ] Pago directo a proveedor aprobado
- [ ] Mapa de necesidades
- [ ] Otro: ___
</details>

#### Pricing (validar disposición a pagar)

- Opción 1: fee 0% (sin costo para ONG, donante asume costo de red). ¿Asequible?
- Opción 2: fee 1–3% sobre aportes canalizados. ¿Asequible?
- Opción 3: plan B2B mensual a redes/gobiernos (post-hackathon). ¿Asequible?

<details>
<summary><strong>¿Cuál modelo de precio preferís?</strong> <em>Selección Única</em></summary>

_____Opción 1: fee 0%
_____Opción 2: fee 1–3%
_____Opción 3: B2B mensual
_____Ninguna — precio demasiado alto
</details>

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

<details>
<summary><strong>Nivel de compromiso obtenido:</strong></summary>

- [ ] **Verbal**: "Sí, me interesa" (baja señal)
- [ ] **Tiempo**: acordó siguiente reunión/demo (media)
- [ ] **Reputación**: refirió a otras personas (alta)
- [ ] **Financiero**: pre-pagó/registró/firmó intención (máxima)
</details>

### Captura de contacto

| # | Nombre | Correo | Nivel de compromiso |
| --- | --- | --- | --- |
| 1 | | | Verbal / Tiempo / Reputación / Financiero |

---

## 7. Hallazgos (completar tras entrevistas)

### Resumen

| Dimensión | Resultado | Señal |
| --- | --- | --- |
| Problema confirmado | Sí/No/Parcial | 🟢/🟡/🔴 |
| Solución entendida | Sí/No/Parcial | 🟢/🟡/🔴 |
| Features prioritarias claras | Sí/No | 🟢/🔴 |
| Disposición a pagar | Sí/No/Condicional | 🟢/🟡/🔴 |
| Compromiso | Verbal/Tiempo/Reputación/Financiero | 🟡/🟢/🟢/🟢 |

### Aprendizajes clave
1. `[...]` 2. `[...]` 3. `[...]`

### Ajustes sugeridos
1. `[...]` 2. `[...]`
