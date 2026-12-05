## ADDED Requirements

### Requirement: Necesidades materiales de campaña

El sistema MUST permitir definir necesidades materiales por campaña con etiqueta de ítem, presentación, unidad, cantidad solicitada, prioridad, instrucciones y estado `active` o `closed`.

#### Scenario: Listado público de necesidades activas

- **WHEN** un visitante consulta el detalle de una campaña pública
- **THEN** el sistema SHALL devolver las necesidades materiales activas con cantidad solicitada, comprometida, recibida y restante disponible para nuevos compromisos

### Requirement: Compromiso material con reserva atómica

El sistema MUST registrar un compromiso material del donante autenticado con cantidad, modo `dropoff`, contactos privados e `idempotency_key`, y MUST reservar disponibilidad de forma atómica.

#### Scenario: Overshoot rechazado

- **WHEN** la cantidad pedida supera `available_for_new`
- **THEN** el sistema SHALL rechazar el compromiso con un error claro y sin reducir la disponibilidad

#### Scenario: Reintento idempotente

- **WHEN** el mismo donante repite el compromiso con la misma clave y los mismos datos
- **THEN** el sistema SHALL devolver el compromiso existente sin duplicar la reserva

### Requirement: Ciclo de entrega y recepción parcial

El sistema MUST permitir al donante marcar tránsito, cancelar pendientes, y a la organización aceptar cantidades parciales o totales y rechazar el remanente, registrando eventos con actor, estados y `quantity_delta`.

#### Scenario: Recepción parcial con remanente cancelado

- **WHEN** la organización acepta menos unidades que las comprometidas y cancela el resto
- **THEN** `quantity_received_accepted` SHALL aumentar solo con lo aceptado y la disponibilidad SHALL recuperar el remanente cancelado

#### Scenario: Seguimiento del compromiso

- **WHEN** el donante o la organización consulta el compromiso
- **THEN** el sistema SHALL devolver el historial de eventos ordenado por tiempo (no una barra decorativa)

### Requirement: Historial material del donante

El sistema MUST listar los compromisos materiales del usuario autenticado sin exponer contactos de terceros.

#### Scenario: Pestaña Materiales

- **WHEN** el donante abre `/cuenta/donativos` en la pestaña Materiales
- **THEN** el sistema SHALL mostrar sus compromisos con estado, cantidad y enlace de seguimiento
