---
rendering: static
title: Métricas de impacto
description: Métricas del producto Humanitarian Platform — North Star, AARRR adaptado, indicadores on-chain y de confianza.
status: draft
skill: business-brain
phase: 2
focus: metricas
---

# Métricas de impacto

> Ronda 5 del Lean BMC. Define cómo medimos el impacto y el crecimiento. Toda métrica debe poder **calcularse con datos reales** (app, ledger de Stellar, encuestas) y tener un **dueño** y una **cadencia**.

## 1. North Star Metric (NSM)

Métrica única que resume el valor entregado. Para Humanitarian Platform, la propuesta central es: **trazabilidad verificada del aporte hasta su liberación**.

> **NSM propuesta:** *“Número de aportes liberados con evidencia verificada on-chain por período”*.
>
> Por qué: combina el corazón del modelo (aportes) con lo que lo diferencia (verificación + trazabilidad on-chain). No mide solo volumen ni solo confianza: mide el **ciclo completo cumplido**.

**Por qué no otra métrica como North Star:**

| Candidata | Por qué no es central |
| --- | --- |
| Aportes totales | No captura si el dinero llegó con evidencia (podría ser ruido). |
| Organizaciones registradas | Es proxy de adopción, no de impacto. |
| Transacciones en ledger | Medible pero no implica valor humanitario. |

## 2. Marco AARRR adaptado (pirate metrics)

| Etapa | Métrica clave | Definición | Fuente de datos |
| --- | --- | --- | --- |
| **Adquisición** | Visitantes / sesiones por canal | ¿Cuántas personas llegan? | Web analytics (PostHog/GA4) |
| | Organizaciones que inician registro | Tasa de conversión de landing → registro | Base de datos |
| **Activación** | Primera campaña creada | El usuario logra el primer “aha”: crear/ver una campaña con estados | Base de datos |
| | Aporte de prueba (testnet) | El donante completa su primer aporte | Ledger + API |
| **Retención** | Donantes que vuelven a aportar en T+30 | Retención de donantes recurrentes | Base de datos |
| | Organizaciones activas mensuales | OMA: al menos 1 campaña activa | Base de datos |
| **Referencia** | Invitaciones / campañas compartidas | ¿Recomiendan? | Enlace de share + eventos |
| **Ingreso** | Fee de plataforma | % sobre aportes canalizados (hipótesis) | API / Dashboard |

## 3. Métricas de impacto social (outcomes)

Son las que justifican la existencia del producto. Son de **largo plazo** (no diarias).

| Métrica | Fórmula / definición | Meta indicativa |
| --- | --- | --- |
| Necesidades cubiertas | `necesidades con estado=entregada` / `total necesidades activas` | ≥ 60% en pilotos |
| % de aportes verificados | aportes con evidencia aprobada / aportes totales | ≥ 90% |
| Tiempo medio hasta liberación | promedio de días entre aporte y liberación aprobada | < 14 días |
| Monto canalizado con trazabilidad | $ (USD/USDC) liberados con registro on-chain | creciente por mes |
| Transparencia | % de organizaciones con estados visibles públicos | 100% de campañas públicas |

## 4. Métricas on-chain / Stellar (integridad)

Miden la promesa de trazabilidad y los costos de infraestructura.

| Métrica | Definición | Por qué importa |
| --- | --- | --- |
| Trazabilidad verificada | % de aportes cuyo hash de transacción es consultable | Prueba de la propuesta de valor |
| Costo por operación | fees (stroops/XLM) por aporte/liberación | Unidad económica (ver 13) |
| Confiabilidad de escrow | % de liberaciones que se completan en primer intento | Salud del flujo de custodia |
| Evidencias vinculadas | número de evidencias aprobadas por necesidad | Calidad del gate |

## 5. Métricas de confianza (sistema de estados)

Alineadas con el modelo de estados enriquecido (draft/pending/verified/suspended/denied).

| Métrica | Definición |
| --- | --- |
| Organizaciones verificadas | % de organizaciones activas con estado `verified` |
| Tasa de verificación | verificadas / solicitantes |
| Rechazos y suspensiones | alertas de gobernanza (denied/suspended) |

## 6. Métricas financieras

Puente a Space 3. Unidad económica por aporte: `ingreso_por_aporte − costo_variable_por_aporte`. Ver detalle en [13 — Estructura de costos](./13-estructura-de-costos).

| Métrica | Definición |
| --- | --- |
| Fee efectivo | % promedio cobrado sobre aportes canalizados |
| Margen bruto por aporte | ingreso − costo variable (infra + Stellar) |
| Costo de adquisición (CAC) | gasto de marketing / nuevos donantes |
| Valor de vida (LTV) | ingreso esperado por donante en su vida |

## 7. Diagrama: cómo se conectan las métricas

```mermaid
flowchart TD
    A[Adquisición: visitantes / registros] --> B[Activación: primera campaña / primer aporte]
    B --> C[Retención: donantes recurrentes / OMA]
    C --> D[Referencia: compartir campañas]
    D --> E[NSM: aportes liberados con evidencia verificada on-chain]
    E --> F[Impacto: necesidades cubiertas / montos canalizados]
    E --> G[Confiabilidad: escrow + costo por operación]
```

## 8. Cadencia y dueños

| Frecuencia | Qué se revisa | Dueño sugerido |
| --- | --- | --- |
| Semanal | AARRR + bugs + states en la app | Equipo de producto |
| Quincenal | Costo por operación, unidad económica | Equipo de producto / finanzas |
| Mensual | NSM, impacto social, confianza | Fundador / comité |
| Por hito | Verificación de hipótesis de la ronda | Fundador |

## 9. Supuestos a validar

- Que el NSM propuesto sea el correcto (validar con entrevistas, ronda 6).
- El canal de adquisición dominante (web vs partners vs redes).
- Si el fee afecta la retención de donantes (disposición a pagar).
- Calidad de datos: asegurar instrumentación desde el MVP (PostHog + ledger).

## 10. Herramientas

- Análisis de producto: PostHog (o GA4).
- On-chain: Horizon/RPC de Stellar; dashboard de fees (ver 13).
- Negocio: hoja de cálculo del BMC; luego dashboard KPI (Space 3).
