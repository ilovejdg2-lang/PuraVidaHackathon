# raise-on-chain Specification

## Purpose
Permite a un donante registrar un aporte humanitario on-chain con trazabilidad desde la firma hasta la inclusión en el ledger, sin depender de un API de aplicación en fase 1.

## Requirements

### Requirement: Donante puede iniciar un aporte on-chain

El sistema MUST permitir que un usuario autenticado en cliente inicie un flujo de aporte que termina en una transacción Stellar/Soroban confirmada o en un error explícito antes de persistir estado engañoso.

#### Scenario: Aporte aceptado por la red

- **WHEN** el donante confirma monto y red local o de prueba está disponible
- **THEN** el sistema MUST devolver un identificador de transacción consultable (hash / id) o equivalente observable

#### Scenario: Red no disponible

- **WHEN** Horizon/RPC no responde o la red configurada está caída
- **THEN** el sistema MUST mostrar fallo sin registrar éxito falso en UI ni almacenamiento local crítico

### Requirement: Registro on-chain referencia el raise humanitario

El sistema MUST asociar cada aporte exitoso al contrato o lógica on-chain de `donation-manager` (o sucesor documentado en el change), de forma auditable por terceros.

#### Scenario: Consulta posterior al aporte

- **WHEN** un operador posee el id de transacción del aporte
- **THEN** MUST poder verificar en explorer o CLI local que la invocación corresponde al contrato del raise

### Requirement: Camino crítico sin Nest en fase 1

El flujo de aporte on-chain MUST completarse sin llamadas obligatorias a `apps/api` ni secretos SDP en el navegador.

#### Scenario: Aporte sin API Application

- **WHEN** `apps/api` está detenido pero Stellar local y Humanitarian Web están activos
- **THEN** el donante MUST poder completar o recibir error de red/contrato sin depender de Nest
