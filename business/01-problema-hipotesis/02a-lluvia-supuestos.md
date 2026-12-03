---
rendering: static
title: Lluvia de supuestos
description: Assumption Brainstorm — poblada desde Propuesta Inicial.docx (Humanitarian Platform).
status: draft
skill: problem-validation
phase: 2a
source: business/Propuesta Inicial.docx
---

# Lluvia de supuestos (Assumption Brainstorm)

> **Fuente de input**: [`../Propuesta Inicial.docx`](../Propuesta%20Inicial.docx) — Red latinoamericana de respuesta y financiamiento transparente ante emergencias.
> Plantilla: [`../_templates/assumption-brainstorm.md`](../_templates/assumption-brainstorm.md).
> Metodología: *Lean Customer Development* (Alvarez, 2014) cap. 2.

**Modo**: individual (equipo hackathon puede re-clusterizar después).

---

## 1. Los 12 prompts (Opción B — contextualizados)

### 1.1 Problema del cliente

> *"Creemos que nuestros clientes experimentan ______ como problema."*

- Los donantes envían artículos que **no se necesitan** y desconocen si llegaron.
- Las organizaciones (ONG, albergues, gobiernos locales) coordinan solicitudes, inventarios, compras y entregas **bajo presión** sin un mapa consolidado.
- Las comunidades damnificadas no tienen un canal confiable para publicar **necesidades actualizadas** (agua vs medicamentos vs materiales).
- Los suministros no solicitados **consumen** almacenamiento, transporte y personal que deberían ir a lo prioritario.

### 1.2 Disposición a invertir

> *"Creemos que los clientes están dispuestos a invertir ______ para resolver este problema."*

- Donantes: dinero o compromiso de suministros si pueden **elegir una necesidad concreta** y ver estado (pendiente → entregada).
- Organizaciones verificadas: tiempo de operación (inventario, evidencia de entrega) a cambio de **legitimidad y fondos liberados por hitos**.
- Proveedores locales: aceptar pago vía plataforma si el flujo es más predecible que donaciones ad hoc.

### 1.3 Stakeholders

> *"Usar vs comprar…"*

- **Usuarios**: comunidades / asociaciones comunales (reportes), albergues y ONG (inventario + solicitudes), donantes (mapa + aporte), proveedores (cumplimiento).
- **Compradores / pagadores**: donantes individuales y empresas; posiblemente gobiernos o fondos humanitarios que financian la operación de la plataforma.
- **Gatekeepers**: institución que **declara/valida la emergencia**; organizaciones autorizadas que confirman entrega y liberan escrow.

### 1.4 Alternativa actual (competencia real)

- Grupos de **WhatsApp / Telegram**, llamadas y Excel entre albergues y voluntarios.
- Campañas genéricas en redes / crowdfunding **sin** vínculo a necesidad + evidencia.
- Sistemas humanitarios / autoridades existentes (la propuesta **no los sustituye** — asume coexistencia).
- Envío de dinero a “cuenta general” de una ONG sin trazabilidad por ítem.

### 1.5 Beneficio principal post-uso

- Menos **duplicación** y menos donaciones inútiles.
- Cada aporte económico ligado a una necesidad (ej. 200 filtros de agua) con estado visible.
- Fondos en **escrow** (Trustless Work) liberados por hitos cuando hay evidencia + aprobación.
- Coordinación más oportuna en el mapa de zonas / puntos de atención / necesidades pendientes.

### 1.6 Impacto del problema

- **Frecuencia**: picos en desastres (terremotos, inundaciones, huracanes, incendios, deslizamientos); necesidades cambian **rápido** durante el evento.
- **Consecuencia si no se resuelve**: damnificados (hogares de bajos ingresos, personas mayores, con discapacidad, rurales/aisladas) reciben ayuda tarde, incorrecta o nula; operadores agotan logística en lo no prioritario.

### 1.7 Herramientas y hábitos actuales

- Mensajería informal + hojas de cálculo + visitas físicas a albergues.
- Billeteras / pagos tradicionales; baja adopción de crypto salvo que la UX sea **inicio de sesión sencillo** (hipótesis Cavos).
- Stellar + escrow + billetera integrada aún **no** son el hábito default del sector humanitario LATAM.

### 1.8 Influencias de compra

- **Económico**: presupuesto del donante / compliance de empresas.
- **Social**: confianza en organizaciones **verificadas** y evidencia de entrega.
- **Organizacional**: quién puede declarar emergencia y quién autoriza liberación de fondos.

### 1.9 Comodidad con tecnología

- Donantes urbanos: media-alta (mapa web + pago).
- Operadores de albergue en campo: variable; necesitan UX **simple**, offline-tolerant o baja fricción.
- Comunidades rurales/aisladas: baja — reportes deben poder hacerse por proxy (asociación comunal / voluntario).

### 1.10 Canales de descubrimiento

- Redes de ONG, gobiernos locales, hackathons Stellar, donantes corporativos, comunidades Cavos/Stellar.

### 1.11 Momento de adopción (trigger)

- Declaración/validación de una **emergencia** por entidad autorizada → se habilita la página del evento.

### 1.12 Qué los haría cambiar

- Trazabilidad por necesidad + escrow por hitos + mapa vivo que demuestre **menos desperdicio** que el status quo.

---

## 2. Clusters temáticos

| Cluster | Temas |
| --- | --- |
| A. Información de necesidades | Reportes, mapa, estados de necesidad, anti-duplicación |
| B. Coordinación operativa | Inventario albergue, proveedores, tránsito, evidencia |
| C. Dinero verificable | Stellar ledger, escrow Trustless Work, pago a proveedor aprobado |
| D. Adopción / confianza | Verificación de orgs, Cavos UX, no sustituir autoridades |
| E. Segmentos vulnerables | Damnificados prioritarios vs operadores vs donantes |

---

## 3. Matriz Riesgo / Incertidumbre

| | **Conocido / familiar** | **Desconocido / incierto** |
| --- | --- | --- |
| **Alto riesgo si fallamos** | A: sin mapa vivo, donaciones siguen mal asignadas | **B (prioridad)**: orgs adoptan inventario+evidencia bajo presión; escrow/hitos son aceptados por donantes y gatekeepers |
| **Bajo riesgo relativo** | WhatsApp/Excel siguen existiendo como fallback | Tokenización / wallet crypto como fricción para donante ocasional |

### Top 3 supuestos Cuadrante B (testear en entrevistas)

1. **Organizaciones y albergues** publicarán y mantendrán solicitudes/inventario en la plataforma **durante** la emergencia (no solo después).
2. **Donantes** prefieren (y pagan más / actúan más) cuando el aporte está ligado a una necesidad concreta + evidencia, vs cuenta general.
3. **Escrow por hitos** (Trustless Work) + confirmación de org autorizada es **aceptable** para donantes y operadores (legal, cultural, operativo) — no lo ven como fricción bloqueante.

---

## 4. Hipótesis de problema refinada

> Creemos que **operadores humanitarios (albergues, ONG, gobiernos locales) y donantes en LATAM** experimentan **descoordinación y desperdicio de ayuda** cuando **ocurre un desastre y las necesidades cambian rápido entre comunidades**, debido a **falta de información consolidada, trazabilidad por necesidad y liberación verificable de fondos**, sin un centro digital que conecte reportes, mapa, proveedores y pagos (Stellar) con evidencia de entrega.

---

## 5. Pendiente de validación humana

- [ ] Revisión del fundador / equipo: ¿faltan supuestos? ¿contradiciones?
- [ ] Aprobar este documento antes de ejecutar `/customer-interview-system`
