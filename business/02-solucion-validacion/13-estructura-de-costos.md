---
rendering: static
title: Estructura de costos
description: Costos fijos/variables por fase, con estimaciones a validar.
status: draft
skill: business-brain
phase: 2
focus: bmc
---

# Estructura de costos

> Estimaciones preliminares (rangos) a validar en el modelo financiero (Space 3). Sin valores confirmados.

## 1. Infraestructura y servicios (mensual, Fase 1→2)

| Ítem | Tipo | Estimación | Notas |
| --- | --- | --- | --- |
| Vercel (frontend) | fijo | $0–20/mes | Hobby gratis; Pro ~$20 |
| Render (API) | fijo | $7–25/mes | Starter; escala con uso |
| Neon (base de datos) | fijo | $0–19/mes | Free tier; Launch $19 |
| Stellar (cuotas on-chain) | variable | ver § Costos de Stellar | Fees de inclusión + resource fees Soroban |
| Trustless Work (API) | variable | por uso | Depende del volumen de escrows |
| Almacenamiento de evidencias | variable | $0–5/GB/mes | Imágenes/PDF subidos |
| Herramientas CI/dev (repos, CI) | fijo | $0–10/mes | Planes gratuitos/Pro |

**Subtotal infra Fase 1:** ~$15–50/mes (principalmente gratis).  
**Subtotal infra Fase 2 (escala):** ~$80–200/mes con operaciones activas.

## 1b. Costos de Stellar (detalle)

Stellar tiene **dos tipos de fee** (pagos en XLM):

1. **Inclusion fee** (toda transacción): `# operaciones × base fee efectivo`. El mínimo de red es **100 stroops por operación** (1 stroop = 0.0000001 XLM ⇒ 0.00001 XLM/op). Transacciones clásicas pueden llevar hasta 100 ops.
2. **Resource fee** (solo transacciones de **smart contract / Soroban**): al `inclusion fee` se le suma un fee por recursos metered:
   - Instrucciones CPU, accesos a ledger entries, bytes I/O, tamaño de transacción, tamaño de eventos/return value, y rent de ledger (TTL/space).
   - Se compone de parte no-refundable (CPU/lectura/escritura/bandwidth) + refundable (rent/eventos/return), reconciliada contra uso real.
   - Las transacciones Soroban permiten **1 operación**; se obtiene el `resourceFee` exacto vía `simulateTransaction` (RPC).

**Comportamiento de precio:**
- En tráfico normal se paga el mínimo (100 stroops/op); **surge pricing** sube la tarifa cuando la red está congestionada (las transacciones de smart contracts lo sufren más).
- El **almacenamiento** tiene precio dinámico según el tamaño del ledger (los writes suben cuando el ledger crece).

**Números concretos (referencias abajo):**
- **Inclusion fee mínimo:** 100 stroops/op = **0.00001 XLM** por operación (transacciones clásicas).
- **Reservas de cuenta** (validado contra Stellar Docs — Lumens): la reserva base es **0.5 XLM**; cada cuenta exige 2 reservas ⇒ **1.0 XLM mínimo** por cuenta. Cada subentry (trustline, offer, signer, data entry) suma **0.5 XLM**; una trustline de pool share cuenta doble (1 XLM). Impacto: crear cuentas para donantes/organizaciones (y trustlines de USDC) requiere XLM reservado. Los datos de smart contracts pagan *rent* (no reservas).
- **Soroban (smart contract):** además del inclusion fee, un **resource fee** por recursos metered. Los fees se cotizan en **stroops** (1 stroop = 0.0000001 XLM; 1 XLM = 10,000,000 stroops) y se pagan en XLM. Perfil publicado (Cheesecake Labs, 220 tx): promedio ≈ **215k–261k stroops** = **0.0215–0.0261 XLM**. Orden de magnitud: **fracciones de centavo**, mucho menor que otras redes. *(El equivalente en USD es ilustrativo del momento de la medición y varía con el mercado; no usarlo como cifra fija.)*
- **Surge pricing:** en congestión el fee sube; las transacciones Soroban lo sufren más (más probable pagar el máximo bid).
- **Almacenamiento:** precio dinámico según tamaño del ledger (los writes suben cuando crece).

**Estimación práctica para este producto:**
- Operaciones clásicas (cuentas, trustlines, transfers): despreciables (~0.00001 XLM/op), pero **las reservas sí importan** al crear cuentas/trustlines.
- **Invocaciones Soroban (raise/escrow/verificación):** son las llamadas a smart contracts
  (p.ej. `donation-manager`). Cada una paga un `inclusion fee` + un **resource fee** que
  depende de los recursos consumidos (instrucciones CPU, accesos a ledger entries, bytes de
  I/O, tamaño de transacción y eventos, y rent de almacenamiento). A más complejidad
  (loops, storage, eventos), mayor fee. No es un precio fijo: **primero se simula** con
  `simulateTransaction` (RPC) para obtener el `resourceFee` requerido, se declara en el
  envelope y luego se firma/envía; si no alcanza, la transacción falla. Se optimiza
  siguiendo la guía *analyzing smart contract cost* (storage adecuado, eventos vs storage,
  batch, tamaño del wasm) y se mide con `stellar contract invoke --cost` y Clippy.
- **Escala:** en el hackathon el volumen es bajo y el impacto en XLM es mínimo (centavos).
  Al escalar, el costo = número de invocaciones × fee por invocación + reservas de XLM por
  cuenta/trustline → se modela en el Space 3 (unit economics). No fijar un equivalente USD
  (cambia con el mercado).

**Herramientas para medir/optimizar (cómo/para qué):**
- **`simulateTransaction` (RPC):** dry-run de la invocación; devuelve el `resourceFee` y los recursos requeridos. **Cuándo:** antes de cada invocación para declarar el fee correcto y evitar fallos (`RESOURCE_LIMIT_EXCEEDED`).
- **`stellar contract invoke --cost`:** tras enviar, imprime el desglose (inclusion fee, resource fee, no-refundable/refundable, reembolso). **Cuándo:** para auditar el costo real de funciones concretas.
- **Clippy (Rust):** análisis estático que detecta asignaciones/redundancias y problemas de rendimiento. **Cuándo:** en CI/local durante el desarrollo del contrato.
- **Guía *analyzing smart contract cost*:** patrones para reducir costo:
  - **Storage:** elegir `persistent` (alto, durable), `temporary` (barato, con TTL) o `instance` (pequeño, acoplado al contrato) según el dato.
  - **Eventos vs storage:** eventos son más baratos que escribir storage para datos que no se consultan on-chain con frecuencia.
  - **Batch:** agrupar operaciones para reducir llamadas externas costosas.
  - **Tamaño del wasm:** `stellar contract build --optimize` (por defecto en CLI recientes) y evitar dependencias grandes.

**Costo de desarrollo realista (contexto del equipo):**
- **El equipo construye el stack** (monorepo propio): el costo principal es **tiempo del equipo** (costo de oportunidad), no dinero desembolsado.
- **Presupuesto inmediato:** el premio del hackathon (~**$5,000 USD** Instaward, según el equipo) es el techo real inmediato. Por lo tanto, cualquier gasto externo debe ser **mucho menor** o priorizar tiers gratuitos (Vercel/Render/Neon) y desarrollo propio.
- **Referencia de mercado (Dotsquares 2026):** los rangos genéricos ($20k–80k+ para MVP/DApp/enterprise, auditoría $5k–25k) son **costo de reemplazo/tercerizar** para un cliente corporativo; **no aplican** como presupuesto aquí porque no contratamos ese build. Sirven solo para dimensionar el valor del stack construido.
- **Auditoría de smart contract — subsidiada por SDF:** la Stellar Development Foundation ofrece el **Soroban Security Audit Bank** que subsidia (créditos ~$1M en el programa inicial; 40+ auditorías realizadas, $3M+ desplegados) auditorías con estudios top-tier (Ottersec, Veridise, Runtime Verification, CoinFabrik, QuarksLab, Coinspect) para proyectos Soroban elegibles. Si no se accede al subsidio, el costo out-of-pocket de un MVP chico ronda $2k–10k (a validar).

### Ruta a "alta prioridad" (Audit Bank) — OPCIONAL / FUTURA
- **Decisión actual:** **no aplicar al SCF en esta etapa** (para no cruzar/auto-descalificar la participación del equipo/otros ventures y mantener éste proyecto en su propia entidad).
- **Elegibilidad (si se decide luego):** ser proyecto premiado por el **Stellar Community Fund (SCF)** — la aceptación califica automáticamente.
- **Prioridad del programa (20–30 proyectos):** prioriza protocolos financieros que gestionan valor on-chain e infraestructura/contratos. Nuestro raise + escrow por hitos encaja; narrarlo así en la aplicación.
- **Selección por:** participación en el ecosistema, disposición para auditar (audit-ready) e involucramiento con SCF.
- **Audit-ready (guía SDF/Certora):** threat modeling + invariantes desde el diseño, Rust limpio/verificación-friendly, tests (unit/property/fuzz), contrato optimizado.
- **Alternativas sin SCF:** auditoría chica auto-financiada ($2k–10k) post-hackathon, otros grants/programas (no SCF), revisión comunitaria + open source, y reintentar SCF cuando convenga bajo la entidad correcta.
- **Costos operativos diarios:** los de infra y Stellar (§1/§1b); no los de desarrollo.

**Referencias (fuentes primarias preferidas):**
- [Stellar Docs — Lumens (XLM): reservas y mínimo de cuenta](https://developers.stellar.org/docs/learn/fundamentals/lumens)
- [Stellar Docs — Accounts: base reserves & subentries](https://developers.stellar.org/docs/learn/fundamentals/stellar-data-structures/accounts.md#base-reserves-and-subentries)
- [Fees, Resource Limits & Metering](https://developers.stellar.org/docs/learn/fundamentals/fees-resource-limits-metering) · [Analyzing smart contract cost](https://developers.stellar.org/docs/build/guides/fees/analyzing-smart-contract-cost) · [Stellar Lab — Network Limits](https://lab.stellar.org/network-limits)
- [Cheesecake Labs — Soroban fees (medición)](https://cheesecakelabs.com/blog/how-much-do-soroban-fees-cost/) · [Dotsquares — Blockchain development cost 2026 (benchmark build)](https://www.dotsquares.com/press-and-events/tech/blockchain-development-cost)
- Nota: AnyGen no es fuente primaria; se descartó como base de las cifras (solo validación cruzada).
- [SDF — Soroban Security Audit Bank (grants/funding)](https://stellar.org/grants-and-funding/soroban-audit-bank) · [Blog SDF: The Soroban Audit Bank](https://stellar.org/blog/developers/the-soroban-audit-bank-fostering-a-secure-smart-contract-ecosystem) · [Lumenloop: expansión del programa ($3M+, 40+ auditorías)](https://lumenloop.com/news/soroban-security-audit-bank-raising-standard-smart-contract) · [Certora: roadmap audit-ready Soroban](https://www.certora.com/blog/roadmap-to-a-soroban-security-audit) · [Stellar Community Fund](https://communityfund.stellar.org)

## 2. Operaciones y cumplimiento

| Ítem | Tipo | Estimación |
| --- | --- | --- |
| Validación de organizaciones/proveedores | humano (fijo) | X h/mes |
| Soporte y moderación de reportes/evidencias | humano (variable) | Y h/mes |
| Revisión de PII/privacidad | humano (variable) | Z h/mes |
| Auditoría on-chain / reconciliación | semi-automático | bajo |

> Las horas humanas dependen del volumen; se cuantifican con el modelo financiero.

## 3. Promoción y canales

| Ítem | Tipo | Estimación |
| --- | --- | --- |
| Contenido (YouTube/Spotify/TikTok/IG/FB/X/LinkedIn) | humano | horas |
| Pauta en redes (opcional) | variable | $0–300/mes |
| Medios tradicionales (radio/TV/prensa) | variable | eventos puntuales |
| Marcas personales del equipo | humano | horas |

## 4. Costos fijos vs variables

- **Fijos:** hosting, herramientas, base de la plataforma.  
- **Variables:** cuotas on-chain, almacenamiento de evidencias, pauta, horas de operación según volumen.  
- **Driver principal:** el costo unitario de **evidencia y verificación** y el **volumen de transacciones**.

## 5. Inversión inicial estimada (proyecto)

| Concepto | Rango |
| --- | --- |
| Infra arranque | $50–200 |
| Herramientas/registros | $0–50 |
| Tiempo de equipo (hackathon) | horas (no monetizado en Fase 1) |

## 6. Sensibilidad y riesgos
- Dependencia de tiers gratuitos → riesgo si el tráfico crece antes de monetizar.
- Si el volumen de evidencias escapa, el costo de almacenamiento y revisión sube.
- Los fees/B2B deben cubrir los costos variables al escalar (break-even a definir en Space 3).

## 7. Modelado financiero preliminar (puente a Space 3)

> Preliminar, con supuestos explícitos. El modelo formal vive en Space 3 (`03-ejecucion/03-modelo-financiero.md`).

### Unidad económica (por aporte verificado)
| Componente | Estimación | Notas |
| --- | --- | --- |
| Fee on-chain (clásico + Soroban) | ~0.001–0.01 USD | stroops/XLM; varía con mercado |
| Almacenamiento de evidencia | ~0.001–0.01 USD | por imagen/PDF |
| Costo de operación (revisión) | fracción de hora | depende del volumen |

### Ingreso por aporte
- **Fees de plataforma** (hipótesis): ejemplo **1–3%** sobre el aporte canalizado. A definir.
- Alternativa **B2B**: contrato mensual a redes/gobiernos (post-hackathon).

### Punto de equilibrio simplificado
- Se cubren los costos variables cuando `ingreso_por_aporte ≥ costo_variable_por_aporte`.
- Fórmula rápida: `fee% × monto_promedio ≥ costo_variable_unitario`.
- Ejemplo: si el costo variable unitario ≈ $0.02 y el monto promedio ≈ $100, un fee ≥ **0.02%** cubre lo variable; el fee real sugerido (1–3%) deja margen para fijos y operaciones.

### Proyección ilustrativa (6–12 meses) — supuestos a validar
| Escenario | Aportes/mes | Monto prom. | Fee 2% | Costo variable | Margen bruto |
| --- | --- | --- | --- | --- | --- |
| Temprano | 50 | $100 | $100 | ~$25 | ~$75 |
| Crecimiento | 500 | $100 | $1,000 | ~$250 | ~$750 |
| Escala | 5,000 | $100 | $10,000 | ~$2,500 | ~$7,500 |

> Nota: incluye supuestos de volumen y fee; el costo fijo (infra $50–200/mes) se resta del margen bruto. Se refina en Space 3.

### Sensibilidad
- El **costo variable por evidencia** es el driver más sensible.
- El **fee%** y el **monto promedio** definen el margen.
- El XLM/USD no debe fijarse; modelar en XLM.

## 8. Supuestos a validar
- Confirmar precios vigentes de Vercel/Render/Neon/Trustless Work.
- Cuantificar horas de operación por volumen.
- Definir % de fee que cubre costos variables (validar disposición a pagar).
