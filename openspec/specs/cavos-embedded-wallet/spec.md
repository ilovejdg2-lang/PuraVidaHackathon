# cavos-embedded-wallet Specification

## Purpose
Provee en Humanitarian Web una billetera embebida mínima (Cavos) para obtener G-address y firmar transacciones del raise sin exponer claves de servicio ni API keys de backend.

## Requirements

### Requirement: Cliente obtiene dirección Stellar firmable

El sistema MUST permitir que el usuario obtenga o visualice una G-address utilizable para firmar transacciones del raise en fase 1.

#### Scenario: Primera conexión de billetera

- **WHEN** el usuario inicia sesión o conecta la billetera embebida en Humanitarian Web
- **THEN** el sistema MUST exponer la dirección pública antes de habilitar el botón de aportar

### Requirement: Firmas ocurren en Presentation

Las operaciones de firma criptográfica del aporte MUST ejecutarse en el cliente (Presentation); MUST NOT transmitir secretos de firma al Application API en fase 1.

#### Scenario: Firma de transacción de aporte

- **WHEN** el usuario confirma un aporte
- **THEN** la firma MUST completarse en cliente y solo el resultado de transacción firmada MUST enviarse a la red Stellar

### Requirement: Sin secretos SDP en el navegador

Humanitarian Web MUST NOT cargar, solicitar ni almacenar la API key del Financial Controller ni credenciales SDP.

#### Scenario: Inspección de configuración cliente

- **WHEN** se audita el bundle o variables públicas de `apps/web`
- **THEN** MUST NOT existir secretos SDP ni API keys de proxy de desembolso en variables expuestas al browser
