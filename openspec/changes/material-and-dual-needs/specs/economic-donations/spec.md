## MODIFIED Requirements

### Requirement: Preparación y firma del depósito

El sistema MUST preparar un depósito en el escrow autorizado de una campaña activa, validando monto, saldo disponible, billetera y destino. Cavos SHALL firmar en el cliente. Cuando exista una necesidad económica activa vinculada a la campaña, el flujo «Donar dinero» MUST asociar el aporte a esa necesidad sin alterar la reconciliación on-chain.

#### Scenario: Donar dinero desde necesidad económica

- **WHEN** el detalle de campaña muestra una necesidad económica activa con identificador
- **THEN** el CTA «Donar dinero» SHALL iniciar el flujo existente hacia `/campanas/[id]/donar` con referencia a esa necesidad si está presente

#### Scenario: Etiquetas de estado claras

- **WHEN** el escrow no está listo o la campaña no admite aportes
- **THEN** la UI SHALL mostrar la razón existente (`donationBlockReason`) sin afirmar éxito Testnet
