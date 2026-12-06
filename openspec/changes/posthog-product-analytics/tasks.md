## 1. Proposición y base

- [x] 1.1 Crear el cambio OpenSpec `posthog-product-analytics` (proposal, design, specs, tasks).

## 2. Instalación y provider

- [ ] 2.1 Instalar `posthog-js` (y `posthog-js/react` si aplica) en `apps/web`.
- [ ] 2.2 Crear `PostHogProvider` de cliente en `apps/web` que lea `NEXT_PUBLIC_POSTHOG_KEY`/`NEXT_PUBLIC_POSTHOG_HOST` y se desactive si falta la key.
- [ ] 2.3 Envolver el root layout de `apps/web` con `PostHogProvider`.

## 3. Identificación

- [ ] 3.1 Añadir identificación del usuario autenticado (Auth.js) con `posthog.identify`.

## 4. Eventos de conversión

- [ ] 4.1 Instrumentar el embudo de donante: `campaign_detail_view`, `campaign_detail_cta_aportar`, `donation_start`, `donation_submit`, `donation_success`, `donation_fail`.
- [ ] 4.2 Instrumentar el embudo de organización: `org_onboarding_start`, `org_onboarding_complete`, `org_campaign_create`, `org_evidence_upload`.
- [ ] 4.3 Instrumentar adopción de trazabilidad: `transparencia_view`, `escrow_view`, `mapa_view`.
- [ ] 4.4 Instrumentar fricción de wallet: `wallet_reject`, `wallet_wrong_network`, `wallet_insufficient_fee`.

## 5. Errores y eventos de confianza

- [ ] 5.1 Capturar errores de API en cliente como `error_api_*` (con path, sin datos sensibles).
- [ ] 5.2 Instrumentar transiciones de estados: `org_status_change`, `need_lifecycle_change` (si el cliente tiene visibilidad).

## 6. Pruebas y validación

- [ ] 6.1 Actualizar/crear tests con el provider de PostHog mockeado (`vi.mock`).
- [ ] 6.2 Ejecutar `pnpm typecheck`, `pnpm lint`, `pnpm build` y tests de `apps/web` en verde.
- [ ] 6.3 Escribir `evidence-posthog-product-analytics.md` en la raíz del worktree.
- [ ] 6.4 Pushear la rama y abrir/actualizar el PR draft del hilo B.
