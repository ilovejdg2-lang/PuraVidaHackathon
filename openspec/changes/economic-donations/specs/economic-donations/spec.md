## ADDED Requirements

### Requirement: Saldo disponible de la billetera verificada

El sistema MUST consultar la cuenta Stellar Testnet de la billetera verificada del usuario activo y devolver saldo USDC disponible, emisor, XLM, trustline, estado y fecha de observación.

#### Scenario: Trustline ausente

- **WHEN** la cuenta existe y carece de la trustline del USDC configurado
- **THEN** la consulta SHALL indicar trustline ausente y distinguirla de una trustline con saldo cero

### Requirement: Preparación y firma del depósito

El sistema MUST preparar un depósito en el escrow autorizado de una campaña activa, validando monto, saldo disponible, billetera y destino. Cavos SHALL firmar en el cliente.

#### Scenario: Reintento de preparación

- **WHEN** el mismo donante repite una preparación con la misma clave y los mismos datos
- **THEN** el sistema SHALL recuperar el intento existente

#### Scenario: Envío con Nest detenido

- **WHEN** Nest está detenido y están disponibles Next, Supabase, Trustless Work, Cavos y Stellar
- **THEN** el donante SHALL poder firmar y enviar un depósito de campaña válida y recuperar su hash

### Requirement: Confirmación independiente y única

El sistema MUST comprobar en Stellar Testnet la ejecución exitosa de la operación de depósito, el movimiento de USDC desde la billetera vinculada y la coincidencia de monto y escrow antes de acreditar la contribución.

#### Scenario: Resultado temporalmente desconocido

- **WHEN** Stellar RPC aún no encuentra el hash o no responde
- **THEN** el intento SHALL permanecer recuperable y el progreso confirmado conservará su valor

#### Scenario: Éxito reconfirmado tras una pausa

- **WHEN** un depósito autorizado antes de la pausa llega al ledger y se consulta repetidamente
- **THEN** el sistema SHALL acreditar una sola contribución confirmada

### Requirement: Historial y comprobante privado

El sistema MUST ofrecer historial paginado, total confirmado y comprobantes imprimibles de Stellar Testnet al donante autenticado.

#### Scenario: Acceso a otro donante

- **WHEN** un usuario pide un comprobante ajeno
- **THEN** el sistema SHALL responder como recurso inexistente sin revelar datos de la contribución
