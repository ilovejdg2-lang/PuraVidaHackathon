# Proposal

## Why

Los aportes a necesidades humanitarias hoy pierden trazabilidad entre “doné” y “llegó”. El raise on-chain con billetera embebida (Cavos) en Humanitarian Web permite firmar aportes sin Nest ni secretos SDP en el browser — fase 1 del JTBD donante/operador.

## What Changes

- Definir el camino crítico **raise on-chain**: cliente → Cavos (firma) → Stellar/Soroban (`donation-manager`), sin proxy Nest.
- Integrar **Cavos mínimo** en Presentation (`apps/web`) para G-address / firmas en cliente.
- Documentar límites: API key Financial Controller y SDP vía Nest quedan en **fase 2** (issues de equipo).
- Añadir ADR de capas Clean Architecture (HumanitarianWeb / HumanitarianApi) y tema MUI en grises hasta brand tokens.

## Capabilities

### New Capabilities

- `raise-on-chain`: aportes y registro on-chain de un raise humanitario vía Stellar/Soroban.
- `cavos-embedded-wallet`: billetera embebida mínima en Humanitarian Web para autenticar y firmar el raise.

### Modified Capabilities

- (ninguno — store local sin living specs aún)

## Impact

- `apps/web` (Presentation), `packages/stellar`, `contracts/donation-manager`.
- `apps/api` / Nest / SDP **fuera** del camino crítico fase 1.
- Business Brain (`business/`) y Holocron `docs.json` enlazan JTBD + BMC + pitch.
