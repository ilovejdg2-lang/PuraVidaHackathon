## Why

La plataforma promete trazabilidad verificada del aporte y un modelo de confianza por estados, pero hoy no hay instrumentación de producto. No podemos afirmar conversión, activación ni salud de la verificación sin datos. El documento de métricas (business/02-solucion-validacion/14-metricas-de-impacto.md) define un North Star (aportes liberados con evidencia verificada on-chain) y un marco AARRR, pero no existe telemetría que lo alimente.

## What Changes

- Integrar PostHog Cloud como plataforma de product analytics en la aplicación web (`apps/web`).
- Capturar eventos autocaptured (páginas, clics) y eventos custom de conversión.
- Identificar usuarios autenticados (Auth.js) y anónimos con ID de dispositivo.
- Instrumentar los eventos del embudo de donante y organización, la adopción de trazabilidad, la salud de estados y los errores/fricción de wallet.
- Dejar documentado el mapeo evento → métrica (how-to).

## Capabilities

### New Capabilities

- `posthog-product-analytics`: telemetría de producto en `apps/web` con eventos de conversión, autenticación, trazabilidad y fricción.

### Modified Capabilities

- `identity-persistence`: reutiliza la sesión de Auth.js para identificar al usuario en PostHog (`identify`).
- `campaigns-and-transparency`: los eventos de vista/CTA de campaña y de transparencia alimentan el embudo.

## Impact

No cambia el contrato público de API ni el comportamiento de negocio. Añade inicialización de PostHog en `apps/web/instrumentation-client.ts` y eventos en componentes. PostHog Cloud se configura por variable de entorno (`NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST`). La instrumentación es aditiva y no afecta tests existentes (mock de `posthog-js` en tests).
