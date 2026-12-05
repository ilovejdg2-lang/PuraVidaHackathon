# material-tracking Specification

## Purpose

Aportes materiales multi-ítem con códigos públicos, paquetes/etiquetas, recepción org, distribución visible en transparencia, chat donante↔org y correo sandbox por zona — sin GPS en vivo ni SMTP, y sin tocar el flujo económico (Cavos / Trustless Work / Stellar).

## Requirements

### Requirement: Aporte material de varios ítems

El sistema MUST registrar un aporte autenticado con una o más líneas (necesidad + cantidad), código público `PV-…`, punto opcional de entrega o compra, e `idempotency_key`. MUST reservar disponibilidad junto con los `material_pledges` existentes y MUST rechazar cantidades por encima de lo disponible.

#### Scenario: Dos ítems en un solo aporte

- **WHEN** el donante confirma agua y kits dentro de lo disponible
- **THEN** el sistema SHALL crear un aporte con dos líneas, un código `PV-…` y un hilo de chat, sin duplicar la reserva si se repite la misma clave

#### Scenario: Overshoot

- **WHEN** una línea pide más de lo que queda para nuevos aportes
- **THEN** el sistema SHALL rechazar el aporte completo y SHALL dejar la disponibilidad igual

### Requirement: Paquetes y recepción por código

El sistema MUST permitir armar paquetes con código `PK-…` y MUST aceptar la recepción de la organización bloqueando el paquete con `FOR UPDATE`. La cantidad aceptada MUST NOT superar lo pendiente del paquete.

#### Scenario: Recepción del paquete

- **WHEN** un operador de la campaña recibe el código `PK-…`
- **THEN** el sistema SHALL aumentar solo la cantidad aceptada de ese paquete y la recibida de la línea, y SHALL registrar un evento

#### Scenario: Consulta pública del código

- **WHEN** alguien consulta un código válido sin sesión
- **THEN** el sistema SHALL devolver campaña, estado y cantidades, y SHALL NOT devolver teléfono ni nota de contacto

### Requirement: Distribución

El sistema MUST registrar distribución por necesidad y MUST rechazar una cantidad mayor que lo recibido menos lo ya distribuido. La transparencia MUST mostrar esa cantidad distribuida.

#### Scenario: Distribuir de más

- **WHEN** la organización intenta distribuir más unidades que las recibidas pendientes
- **THEN** el sistema SHALL rechazar la operación

### Requirement: Chat del aporte

El donante y un operador de la organización MUST poder leer y escribir mensajes de texto en el hilo del aporte. Otros usuarios MUST NOT.

#### Scenario: Mensaje del donante

- **WHEN** el donante envía un texto no vacío
- **THEN** el sistema SHALL guardarlo en el hilo de ese aporte y devolverlo al recargar

### Requirement: Aviso sandbox por zona

El sistema MUST guardar preferencias de correo (activado, correo, países, subdivisiones) y, al publicar una campaña, MUST insertar filas `mail_outbox` con estado `sandbox` para los perfiles cuya preferencia coincide con el país o la subdivisión. MUST NOT llamar a un proveedor de correo. Publicar MUST seguir posible si la tabla de correo aún no existe.

#### Scenario: Coincidencia con Liberia

- **WHEN** un perfil activo pide avisos para `CR` o `CR-G-01` y la campaña de Liberia pasa a `active`
- **THEN** el sistema SHALL insertar una fila sandbox para ese correo y SHALL NOT insertar otra si ya existe

### Requirement: Puntos ilustrativos

Los puntos de la semilla de Liberia MUST guardarse con `demo=true` y una dirección. El sistema MUST NOT exponer una posición GPS en vivo del paquete.

#### Scenario: Punto de dropoff

- **WHEN** se consulta los puntos activos de la campaña de inundaciones en Liberia
- **THEN** el sistema SHALL incluir al menos un punto `dropoff` y uno `purchase` con dirección, marcados como demo
