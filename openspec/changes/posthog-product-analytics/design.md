## Context

`apps/web` es un Next.js App Router. Hay sesión mediante Auth.js (port `SessionSubject` en API; en web, el usuario autenticado se conoce en el cliente). Las rutas principales son `/`, `/campanas`, `/campanas/[id]`, `/cuenta/donativos`, `/escrow`, `/organizacion/campanas`, `/transparencia`, `/mapa`. No existe hoy ninguna librería de analytics instalada.

## Goals / Non-Goals

**Goals**. Integrar PostHog Cloud; capturar eventos de página y de conversión; identificar usuarios; exponer un set de eventos consistente con el documento de métricas; no romper build/tests.

**Non-Goals**. Backend analytics (server-side auto-capture), decisiones de pricing/fees, implementación de paneles/dashboards en PostHog, y el hilo de documentación `how-to` que vive en otro cambio/PR.

## Decisions

- Usar `posthog-js` (librería oficial) inicializado desde `apps/web/instrumentation-client.ts` (hook de Next.js que corre antes de la hidratación). La inicialización es solo cliente; no se usa `PostHogProvider` de `posthog-js/react` ni se envuelve el root layout.
- Leer `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` y `NEXT_PUBLIC_POSTHOG_HOST`; si falta el token, la inicialización se desactiva (no captura) sin romper la app. El autocapture de `posthog-js` captura páginas (`$pageview`) y clics; los eventos de conversión se envían explícitamente desde la capa de integración.
- Identificación: un componente cliente consume la sesión de Auth.js y llama a `posthog.identify(user_id)` cuando hay usuario; en otro caso usa el ID de dispositivo que PostHog ya genera.
- Eventos custom con nombres `snake_case` (verbo + objeto) consistentes con el documento de métricas: `campaign_list_view`, `campaign_detail_view`, `campaign_detail_cta_aportar`, `donation_start`, `donation_submit`, `donation_success`, `donation_fail`, `org_onboarding_start`, `org_onboarding_complete`, `org_campaign_create`, `org_evidence_upload`, `transparencia_view`, `escrow_view`, `mapa_view`, `wallet_reject`, `wallet_wrong_network`, `wallet_insufficient_fee`.
- Captura de errores de API en el cliente como `error_api_*` con el path, sin datos sensibles.
- Tests: los componentes que llaman a `posthog.capture` se testean con el provider mockeado (vi.mock).

## Risks / Trade-offs

- PostHog Cloud requiere una key pública; al ser pública no se considera secreto, pero se debe evitar loguearla.
- La autocaptura de clics puede generar volumen; por eso priorizamos eventos custom de conversión.
- Si falta la key, el provider se desactiva silenciosamente (comportamiento esperado en local/testnet), pero debe quedar documentado para no interpretarlo como error.
- El setup de la cuenta/panel PostHog Cloud es operativo y queda fuera del alcance del código (lo documenta el hilo `how-to`).
