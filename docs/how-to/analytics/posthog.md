---
rendering: static
title: PostHog Cloud — setup, eventos y medición
description: Cómo configurar PostHog, qué eventos se capturan y cómo leer las métricas clave (incl. CAC).
---

# PostHog Cloud — setup, eventos y medición

> Esta guía complementa la implementación en `apps/web` (PR del hilo B).

## 1. Setup de PostHog Cloud (operativo)

1. Creá un proyecto en PostHog Cloud (https://app.posthog.com). Elegí la región: **US Cloud**
   (`https://us.i.posthog.com`) o **EU Cloud** (`https://eu.i.posthog.com`) según dónde vivan
   los datos (recomendado EU si el dato es de LATAM/UE).
2. En *Project Settings → API keys*, copiá el **Project Key** (público, empieza con `phc_`).
3. Configurá las variables de entorno en `apps/web` (cliente):
   - `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=<phc_...>`
   - `NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com` (o EU)
   > Nota: estas variables **sí** pueden ir en el cliente (no son secretos). No se loguean.
4. En el hosting (Vercel/Render) añadí las mismas variables. Sin `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`,
   la app funciona normal pero **no captura nada** (no-op).

## 2. Qué se captura (eventos)

Los eventos se dividen en dos grupos:

- **Cableados en la UI hoy** — se disparan desde `apps/web` (PR #36): el funnel de
  donante, las vistas de trazabilidad y los errores de billetera más comunes.
- **Definidos como helpers pero pendientes de cablear** — listos en código para usarse,
  pero todavía no conectados a ningún componente.

### 2.1 Cableados en la UI hoy

| Evento | Cuándo | Propósito |
| --- | --- | --- |
| `campaign_list_view` | abre /campanas | Adquisición/exploración |
| `campaign_detail_view` | abre una campaña | Interés |
| `campaign_detail_cta_aportar` | clic "Donar dinero" | Conversión (paso 1) |
| `donation_start` | inicia el flujo de donación | Funnel |
| `donation_submit` | firma y envía con Cavos | Funnel |
| `donation_success` | verificado on-chain | **Conversión completa** |
| `donation_fail` | falló la verificación | Fricción |
| `transparencia_view` | abre /transparencia | Adopción de trazabilidad |
| `escrow_view` | abre el escrow | Adopción |
| `mapa_view` | abre /mapa | Adopción |
| `wallet_reject` | el usuario rechaza la firma | Fricción |
| `wallet_wrong_network` | red de billetera incorrecta | Fricción |

> `$pageview` (autocapture) se registra en cada navegación: es la base de todo.

### 2.2 Definidos (helpers) pero pendientes de cablear

| Evento | Propósito | Estado |
| --- | --- | --- |
| `org_onboarding_start` | inicio de registro de organización | futuro / por cablear |
| `org_onboarding_complete` | registro de organización completado | futuro / por cablear |
| `org_campaign_create` | la organización crea una campaña | futuro / por cablear |
| `org_evidence_upload` | la organización sube evidencia | futuro / por cablear |
| `wallet_insufficient_fee` | comisión de red insuficiente | futuro / por cablear |

**Identificación:** cuando el usuario entra (Auth.js), se llama `posthog.identify(userId)`.
Al cerrar sesión, `posthog.reset()`. Esto encadena los eventos a la persona correcta.

## 3. Métricas a medir

### Conversión del embudo (funnel)
- **`campaign_detail_view` → `donation_success`**: conversión global de detalle → aporte.
- **`donation_start` → `donation_success`**: conversión del flujo interno (donde suele perderse la gente).
- **`donation_fail`**: dónde y por qué falla (fricción técnica).

### Adopción de la propuesta de valor
- **`transparencia_view` / `escrow_view` / `mapa_view`**: si son ~0, la trazabilidad no se está expresando en la UI.
- **`campaign_detail_cta_aportar`**: interés explícito por aportar.

### Fricción técnica
- **`wallet_reject` / `wallet_wrong_network`**: la fricción #1 en Stellar (cableados en la UI hoy).
  Si es alta, revisar el onboarding de billetera/trustline.
- **`wallet_insufficient_fee`**: definido como helper pero todavía no cableado; cuando se conecte,
  añadirlo al conteo de fricción.

## 4. CAC (Costo de Adquisición) — aunque no tengas LTV aún

El CAC se puede medir **desde ya**, sin esperar al LTV:

`CAC = Gasto de adquisición (o equivalente) ÷ Nuevos donantes/orgs adquiridos`

- **Fase temprana (sin gasto en ads):** usá un proxy de costo: horas de equipo × tarifa,
  o costo de la campaña del hackathon. Registrá "nuevos donantes/orgs activas" del funnel.
- **Fase con ads:** sumá gasto real (Meta/LinkedIn/Google) ÷ nuevos adquiridos.
- **Por qué importa solo:** te dice si un canal es viable **antes** de tener LTV. Si el CAC
  es alto y aún no hay retención, el canal probablemente no sirve.
- **Gift cards (research vs referencia):** una gift card por **entrevista** es un costo de
  research (**no reduce CAC**); una gift card por **referencia efectiva** (el referido completa
  una entrevista) sí reduce CAC. Usar solo la segunda para esta métrica — ver **Template 6**
  en [`00-outreach-templates.md`](../../../business/01-problema-hipotesis/entrevistas/00-outreach-templates)
  (PR #35).
- **Atención:** el funnel de donante (`donation_success`) **sí** es medible hoy. Las métricas de
  org (`org_onboarding_complete`, `org_campaign_create`, …) aún **no** están cableadas, así que por
  ahora no alimentan numerador ni denominador de CAC hasta que se conecten.

## 5. Paneles sugeridos en PostHog

1. **Funnel de donante**: `campaign_detail_view` → ... → `donation_success` (semanal).
2. **Funnel de org (cuando estén cableados)**: `org_onboarding_start` → `org_onboarding_complete`
   → `org_campaign_create` (hoy son helpers sin conectar).
3. **Trazabilidad**: vistas de `transparencia_view`/`escrow_view`/`mapa_view` por semana.
4. **Fricción**: conteo de `wallet_*` y `donation_fail`.
5. **CAC**: tabla de gasto ÷ nuevos adquiridos (manual hasta tener integración).

## 6. Revisión

- Revisar semanalmente. Las métricas y el OKR están **en elaboración** en el business brain
  (PR #35): [`14-metricas-de-impacto.md`](../../../business/02-solucion-validacion/14-metricas-de-impacto)
  y [`08-okr.md`](../../../business/02-solucion-validacion/08-okr). El **KR1.3** del OKR del
  hackathon (Fase 0, O1) es "Instrumentación de producto activa".
- Si una métrica no mejora dos revisiones seguidas: **parar e investigar** (Jidoka) antes de sumar trabajo.
- El objetivo del MVP no es "números lindos", sino **aprender** cuál es el cuello de botella.
