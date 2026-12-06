## ADDED Requirements

### Requirement: Integración de PostHog en el lado cliente

El sistema MUST inicializar `posthog-js` en el cliente de `apps/web` mediante el `instrumentation-client.ts` de Next.js, leyendo `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` y `NEXT_PUBLIC_POSTHOG_HOST`.

#### Scenario: Token ausente

- **WHEN** `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` no está definida
- **THEN** la inicialización SHALL desactivarse sin capturar eventos y sin romper la app

#### Scenario: Token presente

- **WHEN** `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` está definida
- **THEN** la inicialización SHALL arrancar PostHog (con autocapture) y capturar eventos de página por defecto

### Requirement: Identificación de usuario autenticado

El sistema MUST identificar en PostHog al usuario autenticado con su identificador de sesión cuando haya sesión activa de Auth.js.

#### Scenario: Sesión activa

- **WHEN** un usuario está autenticado
- **THEN** el sistema SHALL llamar a `posthog.identify` con el identificador del usuario

#### Scenario: Sesión anónima

- **WHEN** no hay usuario autenticado
- **THEN** el sistema SHALL usar el identificador de dispositivo generado por PostHog sin llamar a `identify`

### Requirement: Eventos de conversión del embudo

El sistema MUST capturar eventos custom de conversión con nombres `snake_case` y atributos consistentes con el documento de métricas.

#### Scenario: Vista de campaña

- **WHEN** un usuario ve el detalle de una campaña
- **THEN** el sistema SHALL capturar `campaign_detail_view` con el identificador de campaña

#### Scenario: CTA aportar

- **WHEN** un usuario hace clic en el CTA "aportar"
- **THEN** el sistema SHALL capturar `campaign_detail_cta_aportar`

#### Scenario: Aporte exitoso

- **WHEN** un aporte se confirma con éxito
- **THEN** el sistema SHALL capturar `donation_success` con monto y campaña

### Requirement: Eventos de fricción de wallet

El sistema MUST capturar fallos de interacción con la billetera indicando el motivo cuando sea observable en el cliente.

#### Scenario: Rechazo de la billetera

- **WHEN** el usuario rechaza la firma en la billetera
- **THEN** el sistema SHALL capturar `wallet_reject`

#### Scenario: Red incorrecta

- **WHEN** la billetera está en una red distinta a la esperada
- **THEN** el sistema SHALL capturar `wallet_wrong_network`

### Requirement: Eventos de adopción de trazabilidad

El sistema MUST capturar las vistas de transparencia, escrow y mapa.

#### Scenario: Vista de transparencia

- **WHEN** un usuario abre la página de transparencia
- **THEN** el sistema SHALL capturar `transparencia_view`
