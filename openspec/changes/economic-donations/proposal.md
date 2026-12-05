## Why

ResQ Network necesita que un donante pueda financiar una campaña en Stellar Testnet, recuperar su historial y comprobar qué depósito aumentó la recaudación. El flujo existente prepara y firma XDR y permite que el navegador declare una contribución confirmada. La inclusión y el movimiento efectivo de USDC deben comprobarse en servidor.

## What Changes

- Mostrar saldo disponible, estado de cuenta y trustline de la billetera verificada.
- Iniciar una donación desde el detalle público, revisar el destino y firmar con Cavos.
- Reutilizar la preparación y el envío de Trustless Work Single Release V2.
- Reconciliar cada depósito con Stellar RPC y publicar solo aportes con evidencia.
- Consultar el historial propio y su comprobante imprimible.

## Capabilities

### New Capabilities

- `economic-donations`: saldo, aportes, reconciliación y comprobantes en Stellar Testnet.

### Modified Capabilities

- `identity-persistence`: reutiliza sesión y prueba de control para consultar el saldo de la billetera propia.
- `raise-on-chain`: el aporte preparado y firmado en la web conserva el recorrido con Nest detenido. La publicación en el historial y en campaña se completa al volver Nest.

## Impact

Campañas conserva el directorio, sus estados y la vista pública. Transparencia consulta la misma contribución canónica. Escrow aporta la preparación y el envío existentes. El cambio incluye una migración incremental, el adaptador Stellar y los contratos HTTP. La creación, liberación, aprobación y devolución de fondos corresponden al flujo de custodia.
