# Tasks

## 1. Infraestructura Stellar local

- [ ] 1.1 Verificar `make stellar-up` y Quickstart en `:8000`; confirmar passphrase en `how-to/stellar/local-network.md` con `make stellar-status`
- [ ] 1.2 Añadir helper en `packages/stellar` para build/sign/submit de prueba y cubrir con unit test que pasa en `make verify`

## 2. Contrato donation-manager

- [ ] 2.1 Reemplazar plantilla `hello` por registro mínimo de aporte acorde a `specs/raise-on-chain/spec.md`; verificar `make contracts-build` y tests Rust del crate
- [ ] 2.2 Desplegar contrato en red local vía target Makefile existente y documentar contract id en how-to de desarrollo local

## 3. Cavos embebido (Presentation)

- [ ] 3.1 Integrar Cavos mínimo en `apps/web` mostrando G-address antes de aportar; verificar manualmente con red local y que `apps/api` detenido no bloquea el flujo
- [ ] 3.2 Auditar variables públicas de `apps/web` y confirmar ausencia de secretos SDP (checklist en PR)

## 4. Flujo raise on-chain en UI

- [ ] 4.1 Pantalla o flujo de aporte que invoca `packages/stellar` tras firma Cavos; verificar id de transacción visible al éxito
- [ ] 4.2 Mapear error RPC/Horizon a mensaje UI en español; verificar escenario red caída (Stellar detenido)

## 5. Integración y documentación

- [ ] 5.1 Actualizar `how-to/getting-started/index.md` con pasos del raise fase 1 y enlace al change OpenSpec
- [ ] 5.2 Ejecutar dogfood `make bootstrap` + aporte manual end-to-end en Humanitarian Web contra Quickstart; capturar tx id en notas de PR