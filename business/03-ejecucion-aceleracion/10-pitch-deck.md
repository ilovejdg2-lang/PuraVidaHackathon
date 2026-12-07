---
marp: true
theme: gaia
size: 16:9
paginate: true
header: "CORA — Humanitarian Platform"
footer: "© 2026 CORA — Hackathón Stellar"
style: |
  /* Deriva de apps/web/src/theme/fromTokens.ts (MUI palette) + design/tokens.json */
  :root {
    font-size: 15pt;
  }
  section {
    background-color: #EFEFE7; /* background.default (marfil) */
    color: #191919; /* text.primary (negro) */
    border-radius: 2px; /* shape.borderRadius */
  }
  h1 {
    color: #191919; /* text.primary */
  }
  h2 {
    color: #554D42; /* text.secondary (texto-suave) */
  }
  .columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  .highlight {
    color: #FF6743; /* primary.main (terracota) */
    font-weight: bold;
  }
  .quote {
    font-style: italic;
    border-left: 4px solid #CEC9BB; /* divider (borde) */
    padding-left: 1em;
    margin-left: 1em;
  }
  .evidence {
    background-color: #F9F8F3; /* background.paper (blanco cálido) */
    border-left: 4px solid #FF6743; /* primary.main */
    padding: 0.5em 1em;
    margin: 1em 0;
  }
  .urgent {
    color: #BD4831; /* secondary.main (arcilla) */
    font-weight: bold;
  }
---

<!--
Estado (2026-12-07): el artefacto vivo es `apps/pitch` (Spectacle + MUI, 14
diapositivas). Ese deck aplica el orden de los 10 mandamientos para un jurado
con inversionistas locales: problema con datos → solución con insight →
demo → tracción → por qué ahora / por qué Stellar → mercado bottom-up →
modelo y números → competencia → valor 10x → GTM → equipo → visión → cierre.

Este archivo queda como banco de contenido largo (MARP) para el leave-behind en
PDF. Si cambia un número en un lado, cambia en el otro en el mismo PR.
-->

# **CORA**

## Humanitarian Platform

<div style="text-align: center; margin-top: 2em;">
Financiamiento transparente ante emergencias, con desembolsos verificables.
</div>

<div style="position: absolute; bottom: 2em; width: 100%; text-align: center;">
Equipo CORA | Hackathón Stellar 2026
</div>

---

<!-- MANDAMIENTO 1: PROBLEMA -->

# **EL PROBLEMA**

## <span class="urgent">No hay forma verificable de demostrar qué pasó con el dinero recaudado</span>

<div class="columns">
<div>

### ¿Por qué?

- Las ONGs recaudan fondos, pero **no pueden probar** que llegaron a una entrega real.
- La confianza del donante y el compliance dependen de promesas off-chain.
- **El escrow es el medio; la evidencia es el producto.**

### ¿Quién se ve afectado?

- Operadores de albergues/ONGs: necesitan demostrar uso de fondos.
- Donantes: quieren ver el impacto concreto de su aporte.
- Proveedores: necesitan cobrar solo contra entrega verificada.

### Impacto del problema

- Consecuencia: donaciones sin trazabilidad → pérdida de confianza.
- Costo actual: auditorías manuales y reportes no verificables.

</div>
<div>

### Evidencia concreta

<div class="evidence">
  <ul>
    <li>El diferenciador CORA: demostrar el <strong>desembolso</strong>, no solo la recaudación.</li>
    <li>La infraestructura humanitaria en Stellar es incipiente.</li>
    <li>Los fondos se liberan solo contra entrega evidenciada.</li>
  </ul>
</div>

</div>
</div>

---

<!-- MANDAMIENTO 2: SOLUCION -->

# **LA SOLUCION**

<div class="columns">
<div>

## Nuestra propuesta única

- **Custodia verificable**: fondos en escrow on-chain (Trustless Work/Stellar testnet).
- **Evidencia con hash**: imágenes/PDF vinculados a la solicitud.
- **Aprobación multi-firmante independiente**: ni el solicitante ni el revisor son el mismo.
- **Liberación on-chain**: solo contra entrega evidenciada y aprobada.

### Conexión directa con el problema

- Problema: dinero sin trazabilidad → **Solución**: cadena completa fondos → evidencia → liberación on-chain con hash.
- Problema: confianza → **Solución**: transparencia pública de recaudación, custodia, desembolsos y evidencias.

</div>
<div>

### Insight único

<div class="evidence">
  La mayoría de plataformas prueban la <em>recaudación</em>. CORA demuestra el
  <em>desembolso</em>: el dinero llega a un destinatario solo contra entrega evidenciada
  y aprobación independiente.
</div>

</div>
</div>

---

<!-- MANDAMIENTO 3: PROPUESTA DE VALOR 10X -->

# **PROPUESTA DE VALOR 10X**

## ¿Por qué somos 10 veces mejores?

<div class="evidence">
  <span class="highlight">Mensaje de valor único:</span>
  Demostramos el desembolso con evidencia, no solo la recaudación. El escrow es el medio; la evidencia es el producto.
</div>

<div class="columns">
  <div style="text-align: center; width: 30%;">
    <h3>Producto</h3>
    <p>Cadena verificable: custodia → evidencia → aprobación → liberación on-chain.</p>
    <p class="highlight">Trazabilidad 100% on-chain</p>
  </div>
  <div style="text-align: center; width: 30%;">
    <h3>Modelo de Negocio</h3>
    <p>Monetización por comisión de plataforma (fees) sobre raises/desembolsos.</p>
    <p class="highlight">Fee parametrizado</p>
  </div>
  <div style="text-align: center; width: 30%;">
    <h3>Estrategia de Precios</h3>
    <p>Acceso de bajo costo para ONGs; transparencia como valor.</p>
    <p class="highlight">Costo bajo vs. auditoría manual</p>
  </div>
</div>

---

<!-- MANDAMIENTO 4: TAM -->

# **TAMAÑO DE MERCADO**

<div class="columns">
<div>

## Análisis de mercado bottom-up

- **TAM (Mercado Total Disponible):**
  - ONGs humanitarias en LATAM + donantes → mercado de financiamiento de emergencias.
- **SAM (Mercado Disponible Servible):**
  - Organizaciones que operan con rails Stellar/stablecoin (USDC).
- **SOM (Mercado Obtenible Servible):**
  - Primer corredor piloto (1 tipo de desastre, 1 red de ONGs).

</div>
<div>

### Fuentes de datos:

<div class="evidence">
  <ul>
    <li>Investigación de mercado del espacio 01 (TAM/SAM/SOM).</li>
    <li>JTBD de desembolsos/Stellar.</li>
  </ul>
</div>

</div>
</div>

---

<!-- MANDAMIENTO 5: COMPETENCIA -->

# **COMPETENCIA**

## Análisis competitivo

<div class="evidence" style="margin-top: 1em;">
  <strong>Ventaja competitiva clave:</strong> demostrar el <strong>desembolso con evidencia</strong>,
  no solo la recaudación.
</div>

<table style="width: 100%; border-collapse: collapse; margin-top: 1em;">
  <tr>
    <th style="border: 1px solid #CEC9BB; padding: 8px; background-color: #FF6743; color: #191919;">Beneficios Prioritarios</th>
    <th style="border: 1px solid #CEC9BB; padding: 8px; background-color: #FF6743; color: #191919;">Nosotros</th>
    <th style="border: 1px solid #CEC9BB; padding: 8px; background-color: #FF6743; color: #191919;">Crowdfunding tradicional</th>
    <th style="border: 1px solid #CEC9BB; padding: 8px; background-color: #FF6743; color: #191919;">SDP / rails</th>
  </tr>
  <tr>
    <td style="border: 1px solid #CEC9BB; padding: 8px;"><strong>Desembolso con evidencia</strong></td>
    <td style="border: 1px solid #CEC9BB; padding: 8px; background-color: #BD4831; color: #F9F8F3;">100%</td>
    <td style="border: 1px solid #CEC9BB; padding: 8px;">20%</td>
    <td style="border: 1px solid #CEC9BB; padding: 8px;">40%</td>
  </tr>
  <tr>
    <td style="border: 1px solid #CEC9BB; padding: 8px;"><strong>Custodia on-chain</strong></td>
    <td style="border: 1px solid #CEC9BB; padding: 8px; background-color: #BD4831; color: #F9F8F3;">Sí</td>
    <td style="border: 1px solid #CEC9BB; padding: 8px;">No</td>
    <td style="border: 1px solid #CEC9BB; padding: 8px;">Sí</td>
  </tr>
  <tr>
    <td style="border: 1px solid #CEC9BB; padding: 8px;"><strong>Aprobación multi-firmante</strong></td>
    <td style="border: 1px solid #CEC9BB; padding: 8px; background-color: #BD4831; color: #F9F8F3;">Sí</td>
    <td style="border: 1px solid #CEC9BB; padding: 8px;">No</td>
    <td style="border: 1px solid #CEC9BB; padding: 8px;">No</td>
  </tr>
</table>

---

<!-- MANDAMIENTO 6: GO-TO-MARKET -->

# **ESTRATEGIA DE MERCADO**

<div class="columns">
<div>

## Características del cliente objetivo

- Perfil: ONGs / albergues / asociaciones en LATAM.
- Comportamiento: coordinación manual con WhatsApp/Excel.
- Necesidad: transparencia y trazabilidad en el uso de fondos.
- Disposición a pagar: baja; low-cost, con valor de compliance.

### Segmentos prioritarios

1. **ONGs verificadas** (prioridad: primera adopción).
2. **Donantes** (particulares y corporativos).
3. **Proveedores locales** (recepción de pagos por entregas).

### Canales específicos

- Canal 1: Hackathón/ecosistema Stellar (visibilidad).
- Canal 2: Red de contactos humanitarios (ONGs).
- Canal 3: SCF Build Award (financiamiento de continuación).

</div>
<div>

### Métricas de adquisición:

<div class="evidence">
  <ul>
    <li>CAC: bajo, por vía orgánica/ecosistema.</li>
    <li>LTV: por comisión sobre volumen de desembolsos.</li>
    <li>Ratio LTV:CAC: a medir con pilotos.</li>
  </ul>
</div>

</div>
</div>

---

<!-- MANDAMIENTO 7: PRODUCTO -->

# **DEMO DEL PRODUCTO**

<div class="columns">
<div>

## Casos de uso específicos

1. **Operador de ONG:**

   - Problema: demostrar uso de fondos recaudados.
   - Cómo lo resuelve: registra evidencia de entrega (imágenes/PDF con hash).
   - Beneficio: auditoría y confianza.

2. **Donante:**

   - Problema: no sabe si su aporte llegó.
   - Cómo lo resuelve: ve el estado hasta la entrega y el desembolso on-chain.
   - Beneficio: confianza y trazabilidad.

3. **Proveedor:**

   - Problema: cobrar solo contra entrega.
   - Cómo lo resuelve: earmark a proveedor aprobado; liberación on-chain.
   - Beneficio: pago garantizado contra fulfillment.

</div>
<div>

### Beneficios principales

- Beneficio 1: trazabilidad 100% on-chain.
- Beneficio 2: aprobación multi-firmante independiente.
- Beneficio 3: transparencia pública.

<div class="evidence">
  <strong>Validación:</strong> la demo funcional implementa el flujo completo en testnet.
</div>

</div>
</div>

---

<!-- MANDAMIENTO 8: PROYECCIONES FINANCIERAS -->

# **PROYECCIONES FINANCIERAS**

<div class="evidence">
  <strong>Nivel de confianza:</strong> fase hackathón, enfoque en demo y tracción inicial.
  Los números son proyecciones a validar con pilotos reales.
</div>

<div class="columns">
<div>

## Proyecciones realistas

- **Ingresos Año 1:** por comisión sobre desembolsos (fee %).
- **Ingresos Año 2:** escala a más ONGs y proveedores.
- **Ingresos Año 3:** volumen consolidado de la red.

## Métricas financieras clave

- Margen bruto: dependiente de infraestructura (Stellar low-cost).
- Burn rate: desarrollo/producto.
- Punto de equilibrio: a definir con adopción.

</div>
<div>

### Supuestos clave

1. Tasa de adopción: a medir con pilotos.
2. Precio promedio: fee sobre desembolso (parametrizado).
3. Tasa de retención: alta si se vuelve workflow crítico.
4. Costo de adquisición: bajo por ecosistema.

</div>
</div>

---

<!-- MANDAMIENTO 9: ASK (hackathón: sin pedido de inversión) -->

# **OBJETIVO (Hackathón)**

<div class="columns">
<div>

## No pedimos inversión; demostramos la tesis

- En la hackathón el objetivo es probar el diferenciador: **desembolso con evidencia**.
- Siguiente paso: **SCF Build Award** para continuar el desarrollo.

### Hitos del proyecto

1. **Hito 1:** demo funcional del flujo completo en testnet (este entregable).
   - Métrica: flujo desembolso con evidencia funcionando.
2. **Hito 2:** SCF Build Award (siguiente funding).
   - Métrica: financiamiento para continuar.
3. **Hito 3:** v2: SDP / contrato Soroban propio / onboarding de ONGs reales.

</div>
<div>

### Lo que buscamos

<div class="evidence">
  <ul>
    <li>Validación del flujo de desembolso con evidencia.</li>
    <li>Feedback de jueces y ecosistema.</li>
    <li>Continuidad: SCF Build Award.</li>
  </ul>
</div>

</div>
</div>

---

<!-- BONUS: TRACCION -->

# **TRACCION**

<div class="columns">
<div>

## Evidencia de tracción

- **Demo funcional:** flujo completo de custodia/desembolso en Stellar testnet.
- **Código:** monorepo con 4 capas (cliente / proxy / backend / on-chain) verificado.
- **CI:** verde (typecheck, tests, Storybook, contracts).

### Validación del mercado

- Pilotos: demo funcionando (en desarrollo).
- NPS: N/A (sin usuarios todavía).
- Testimonios: N/A (hackathón).

</div>
<div>

### Logros clave:

<div class="evidence">
  <ul>
    <li>Split de arquitectura en 4 capas.</li>
    <li>Métricas de impacto implementadas.</li>
    <li>Fee de plataforma parametrizado.</li>
  </ul>
</div>

</div>
</div>

---

<!-- BONUS: EQUIPO -->

# **EQUIPO**

<table style="width: 100%; border-collapse: collapse; margin-top: 2em;">
  <tr>
    <td style="width: 33%; text-align: center; padding: 10px; vertical-align: top;">
      <h3>Angie Alpízar Porras</h3>
      <p><strong>Equipo</strong></p>
      <p>Producto / negocio</p>
    </td>
    <td style="width: 33%; text-align: center; padding: 10px; vertical-align: top;">
      <h3>Elian Camilo Fajardo Gutierrez</h3>
      <p><strong>Equipo</strong></p>
      <p>Ingeniería / contratos</p>
    </td>
    <td style="width: 33%; text-align: center; padding: 10px; vertical-align: top;">
      <h3>Daniel Emil Elizondo</h3>
      <p><strong>Equipo</strong></p>
      <p>Ingeniería / API</p>
    </td>
  </tr>
  <tr>
    <td style="width: 33%; text-align: center; padding: 10px; vertical-align: top;">
      <h3>María del Mar Díaz Ruiz</h3>
      <p><strong>Equipo</strong></p>
      <p>Contacto / producto</p>
    </td>
    <td style="width: 33%; text-align: center; padding: 10px; vertical-align: top;">
      <h3>Andrés Peña Castillo</h3>
      <p><strong>Equipo</strong></p>
      <p>Ingeniería / integración</p>
    </td>
    <td style="width: 33%; text-align: center; padding: 10px; vertical-align: top;">
    </td>
  </tr>
</table>

---

<!-- MANDAMIENTO 10: VISION -->

# **VISIÓN (1º al 3er AÑO)**

<div class="columns">
<div>

## Cómo dominaremos el mercado

- Cuota de mercado objetivo: red de ONGs humanitarias en LATAM.
- Expansión: más corredores y tipos de desastre.
- Desarrollo de producto: SDP, contrato Soroban propio, onboarding.
- Ventajas competitivas sostenibles: moats **Workflow**, **Regulatory**, **Data**, **Network**.

### Impacto en la industria

- Transformación: financiamiento humanitario **verificable**.
- Tendencias: pagos on-chain en sector social.
- Posicionamiento: plataforma de confianza para ayuda humanitaria.

</div>
<div>

<div class="highlight" style="margin-top: 1em; text-align: center; font-size: 1.2em;">
  Que cada aporte humanitario llegue a una entrega evidenciada y verificable.
</div>

</div>
</div>

---

# **GRACIAS**

<div style="text-align: center; margin-top: 4em;">
  <h2>¿Preguntas?</h2>
  <p style="margin-top: 2em;">
    Equipo CORA — Hackathón Stellar 2026<br>
    Contacto: María del Mar Díaz Ruiz<br>
    maria.diaz.ruiz@est.una.ac.cr
  </p>
</div>
