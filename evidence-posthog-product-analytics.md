# Evidencia — PostHog Product Analytics (hilo B)

**Rama/worktree:** `feat/posthog-analytics` · base `origin/dev` (`ba1ea50`).
**OpenSpec:** change `posthog-product-analytics` (válido).

## Qué se implementó

| Pieza | Ubicación | Detalle |
| --- | --- | --- |
| Init PostHog (cliente) | `apps/web/instrumentation-client.ts` | `posthog.init` con `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`/`NEXT_PUBLIC_POSTHOG_HOST`; `try/catch`; solo autocapture (captura `$pageview` por sí mismo, sin `onRouterTransitionStart` manual para evitar duplicación); no-op si falta token |
| Fricción de wallet | `apps/web/app/campanas/[id]/donar/DonationFlow.tsx` | `wallet_wrong_network` cuando la billetera Stellar está en red distinta a testnet; `wallet_reject` cuando el usuario rechaza la firma (detección alineada con `isDeclined` del SDK) |
| Identidad de usuario | `apps/web/src/providers/PostHogIdentity.tsx` | `posthog.identify(userId)` al autenticarse (Auth.js); `posthog.reset()` al logout; montado dentro de `SessionProvider` en `AppProviders` |
| Helper de eventos | `apps/web/src/lib/analytics.ts` | Wrapper `snake_case`; lee token por llamada; no-op si falta; guard de SSR (`typeof window`) |
| Eventos instrumentados | `apps/web/{app,src}` | lista campañas, detalle, CTA aportar, donación (start/submit/success/fail), transparencia, escrow, mapa |
| Fix de config | `pnpm-workspace.yaml` | `core-js: false` (placeholder inválido → booleano) |
| Tests | `apps/web/src/lib/analytics.spec.ts` | 3 casos BDD (con token llama; sin token no-op; wallet_reject) |

## Verificación

| Check | Resultado |
| --- | --- |
| `pnpm typecheck` | ✅ verde |
| `pnpm lint` | ✅ verde (0 warnings) |
| `pnpm build` | ✅ verde (web + api) |
| web `pnpm test` | ✅ 31/31 (5 files, incl. 3 nuevos) |

## Notas de diseño

- El complement de `NEXT_PUBLIC_*` se expone al cliente (público, no secreto); no se loguea.
- `instrumentation-client` corre antes de hydration (patrón oficial Next.js 16).
- La clave de postHog cloud es operativa (crear proyecto) y queda fuera del alcance del código; se documenta en el hilo `how-to` (C).
