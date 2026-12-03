---
title: JTBD — Desembolsos y donaciones (Stellar)
description: Trabajos por Hacer y dimensiones de complejidad contextualizadas a coordinación de ayuda + pagos on-chain.
status: draft
skill: problem-validation
phase: 3
focus: jtbd
source: business/Propuesta Inicial.docx
---

# Trabajos por Hacer (JTBD) — desembolsos / donaciones Stellar

> Definidos desde lo que los actores **hacen hoy** para lograr un resultado — no desde la UI futura.
> Input: propuesta de **Red latinoamericana de respuesta y financiamiento transparente ante emergencias**.
> Stack de referencia (solución, no el job): Stellar (ledger), Trustless Work (escrow por hitos), Cavos (billetera).

Queremos entender **qué tan difícil es hoy coordinar una necesidad humanitaria y mover dinero/suministros hasta la entrega verificada** — desde el reporte de “falta agua en albergue X” hasta “el proveedor cobró y hay evidencia”.

---

## Tabla de trabajos

| # | ¿Quién? | ¿Qué trabajo? | ¿Por qué? | ¿Cuándo / dónde? |
| --- | --- | --- | --- | --- |
| 1 | Operador de albergue / ONG | Priorizar y publicar qué falta (agua, meds, materiales) sin duplicar pedidos | Evitar desperdicio y saturación logística | Durante el evento, en albergue o centro de operaciones |
| 2 | Donante (persona / empresa) | Enviar dinero o comprometer suministros a algo **concreto** y saber si llegó | Confianza y compliance; no “cuenta general” opaca | Tras ver el desastre en medios / red |
| 3 | Organización autorizada / gatekeeper | Confirmar entrega y liberar fondos por hito | Rendición de cuentas ante donantes y autoridades | Cuando hay evidencia (foto, acta, recepción) |
| 4 | Proveedor local | Entregar SKU acordado y cobrar sin intermediario desconocido | Liquidez y claridad de pedido | En compra / tránsito / entrega |

---

## Encargo #1 — Operador (inventario + solicitud)

**Dado que** hay una emergencia declarada y las necesidades cambian por zona  
**Cuando** debo decidir qué pedir, qué ya tengo y qué está en tránsito  
**Entonces**:

- **Funcionales**: lista priorizada de necesidades; menos donaciones no solicitadas; estado pendiente → entregada.
- **Sociales**: coordinación creíble con otras ONG / gobierno local.
- **Emocionales**: menos caos; sensación de control bajo presión.
- **Habilidades duras**: inventario básico, WhatsApp/Excel, contactos de proveedores.

---

## Encargo #2 — Donante (aporte trazable)

**Dado que** quiero ayudar pero no sé qué hace falta ni si llega  
**Cuando** elijo financiar una necesidad concreta (ej. 200 filtros) o un desembolso  
**Entonces**:

- **Funcionales**: destino claro; comprobante / hash / estado de fulfillment.
- **Sociales**: poder mostrar a mi red o a compliance que el aporte fue específico.
- **Emocionales**: confianza; menos miedo a desperdiciar.
- **Habilidades duras**: pago bancario o billetera; leer un mapa de necesidades.

---

## Encargo #3 — Gatekeeper (liberación por hitos)

**Dado que** los fondos pueden estar en escrow hasta evidencia  
**Cuando** una org autorizada confirma la entrega acordada  
**Entonces**:

- **Funcionales**: liberación parcial/total por hito; auditoría mínima.
- **Sociales**: legitimidad frente a autoridades (sin sustituirlas).
- **Emocionales**: no ser el cuello de botella ni el eslabón débil de fraude.
- **Habilidades duras**: revisar evidencia; operar el flujo de aprobación (hoy: email/WhatsApp).

---

## Dimensiones de complejidad (contextualizadas)

Contexto del trabajo: **desde reportar/priorizar una necesidad hasta que el dinero o el suministro queda entregado y verificable** (incluye fricción de desembolso Stellar / escrow si el actor ya intenta trazabilidad on-chain o ancla).

### 1. Conocimientos — 📗📗📗📗 (4/5)

| Nivel | En este trabajo |
| --- | --- |
| 📗 (1/5) | Sé pedir ayuda por WhatsApp con lo que ya conozco. |
| 📗📗 (2/5) | Miro guías rápidas de la ONG / Cruz Roja local. |
| 📗📗📗 (3/5) | Estudio protocolos de inventario y cadenas de suministro humanitario (~1 día). |
| 📗📗📗📗 (4/5) | Necesito a alguien que explique escrow, billeteras (Cavos), o cómo liberar un hito en Stellar/Trustless Work. |
| 📗📗📗📗📗 (5/5) | Formación formal multi-día en finanzas crypto + logística humanitaria. |

**Seleccionado: (4/5)** — el job operativo es conocido; la parte **desembolso verificable on-chain** suele exigir guía.

### 2. Complejidad cognitiva — 🧠🧠🧠🧠 (4/5)

| Nivel | En este trabajo |
| --- | --- |
| 🧠 (1/5) | Sigo una lista fija de donaciones. |
| 🧠🧠 (2/5) | Elijo entre 2–3 SKUs obvios (agua vs comida). |
| 🧠🧠🧠 (3/5) | Re-priorizo según reportes que cambian cada hora. |
| 🧠🧠🧠🧠 (4/5) | Diseño la estrategia de asignación + cuándo liberar un hito de escrow vs esperar más evidencia. |
| 🧠🧠🧠🧠🧠 (5/5) | Rediseño el modelo de coordinación entre orgs/gobierno. |

**Seleccionado: (4/5)** — triage bajo incertidumbre + decisión de liberación de fondos.

### 3. Esfuerzo físico — 💪💪💪 (3/5)

| Nivel | En este trabajo |
| --- | --- |
| 💪 (1/5) | Solo pantallas (donante remoto). |
| 💪💪 (2/5) | Ir al albergue / punto de acopio. |
| 💪💪💪 (3/5) | Cargar, clasificar y mover suministros varias horas. |
| 💪💪💪💪 (4/5) | Logística pesada con ayuda de terceros. |
| 💪💪💪💪💪 (5/5) | Requiere equipo grande pese a limitaciones físicas. |

**Seleccionado: (3/5)** para operadores en campo; donantes puros pueden estar en (1/5).

### 4. Herramientas — 🛠️🛠️🛠️ (3/5) → (4/5) si on-chain

| Nivel | En este trabajo |
| --- | --- |
| 🛠️ (1/5) | Solo WhatsApp + memoria. |
| 🛠️🛠️ (2/5) | Excel / Drive / grupos de Telegram. |
| 🛠️🛠️🛠️ (3/5) | Apps de ONG, formularios, GPS, cámara para evidencia. |
| 🛠️🛠️🛠️🛠️ (4/5) | Billetera Stellar/Cavos, cliente SDP/API de desembolso, panel de escrow. |
| 🛠️🛠️🛠️🛠️🛠️ (5/5) | Herramienta nueva que aún no existe en el mercado. |

**Seleccionado: (3/5)** hoy (mensajería + hojas); **(4/5)** cuando el job incluye desembolso Stellar + escrow.

### 5. Presupuesto — 💸💸 a 💸💸💸💸 (2–4/5 según rol)

| Nivel | En este trabajo |
| --- | --- |
| 💸 (1/5) | Solo tiempo; sin fees. |
| 💸💸 (2/5) | Donación chica o fees de red/billetera. |
| 💸💸💸 (3/5) | Lote de suministros / desembolso de cientos–miles USD. |
| 💸💸💸💸 (4/5) | Campaña empresarial o fondo de respuesta. |
| 💸💸💸💸💸 (5/5) | Operación multi-albergue / grant grande. |

**Seleccionado: (2/5) donante individual; (3–4/5) org / empresa.**

### 6. Tiempo — 🌱🌱🌱 (3/5) en evento agudo

| Nivel | En este trabajo |
| --- | --- |
| 🌱 (1/5) | Pedido y confirmación en menos de 1 h. |
| 🌱🌱 (2/5) | Mismo día (compra + tránsito corto). |
| 🌱🌱🌱 (3/5) | Varios días hasta evidencia y cierre del hito. |
| 🌱🌱🌱🌱 (4/5) | Semanas de seguimiento post-desastre. |
| 🌱🌱🌱🌱🌱 (5/5) | Meses de reconstrucción. |

**Seleccionado: (3/5)** para el ciclo necesidad → desembolso → evidencia → liberación.

---

## Resumen de complejidad (operador + desembolso verificable)

| Dimensión | Nivel | Por qué |
| --- | --- | --- |
| 📗 Conocimientos | 4/5 | Logística conocida; Stellar/escrow no |
| 🧠 Cognitiva | 4/5 | Triage + hitos bajo presión |
| 💪 Física | 3/5 | Campo / acopio |
| 🛠️ Herramientas | 3–4/5 | WhatsApp/Excel hoy; billetera+API mañana |
| 💸 Presupuesto | 2–4/5 | Según donante vs org |
| 🌱 Tiempo | 3/5 | Días por ciclo de necesidad |
| **Promedio (operador)** | **~3.5–4/5** | Alta oportunidad si bajamos complejidad de info + dinero |

---

## Implicación para producto (no es el job)

Reducir complejidad en **herramientas** y **conocimientos** del tramo desembolso (API en `apps/api` vía cliente SDP; UI Next propia sin exponer SDK/SDP al browser) mantiene el JTBD centrado en “asignar y verificar ayuda”, no en “aprender crypto”.
