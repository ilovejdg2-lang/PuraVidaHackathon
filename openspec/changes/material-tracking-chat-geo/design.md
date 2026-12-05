## Context

`resq.material_pledges` reserva un ítem por transacción y la organización lo recibe por id. Las campañas de dinero siguen en Cavos → Trustless Work → Stellar. Esta ampliación vive en el módulo de materiales y en columnas de perfil; no importa el SDK de Stellar en `apps/*`.

## Goals / Non-Goals

**Goals:**

- Código público legible (`PV` aporte, `PK` paquete) y validación de cantidades en `packages/shared`.
- Un aporte con varias líneas, idempotencia y la misma cuenta de disponibilidad que los pledges viejos.
- Paquetes etiquetables, recepción atómica y distribución que no supera lo recibido.
- Chat de texto entre el donante y un operador de la organización de la campaña.
- Preferencias geo y filas `sandbox` al publicar. Si falta la tabla, publicar la campaña igual (el dinero no depende del correo).

**Non-Goals:**

- Rastreo GPS del paquete. El punto guarda dirección e instrucciones.
- Envío SMTP o un proveedor de correo.
- Reemplazar o migrar filas de `material_pledges`.
- Cambiar escrow, hashes o el CTA de donar dinero.

## Decisions

1. **Tabla nueva, pledges intactos.** La disponibilidad suma pledges y líneas de contribución. Así un aporte viejo sigue en el historial y uno nuevo no doble-cuenta si no se copia.
2. **Códigos en el alfabeto sin 0/O/1/I**, forma `PV-XXXX-XXXX` / `PK-XXXX-XXXX`. El QR versión 1-L codifica ese texto; la recepción funciona tecleando el código si el QR no se escanea.
3. **Recepción `FOR UPDATE` del paquete y de sus contenidos.** La cantidad aceptada usa el mismo redondeo a 4 decimales que los pledges.
4. **Un hilo por aporte**, creado al registrar. Mensajes de hasta 2000 caracteres. Sin presencia ni websockets: la pantalla pide actualizar.
5. **Correo solo sandbox.** Al pasar a `active` se insertan filas para perfiles con `notify_enabled` cuyo país o subdivisión coincide. Estado fijo `sandbox`. Un savepoint evita que una tabla ausente aborte la publicación.
6. **`demo=true` en puntos de semilla y en aportes sobre campañas demo.** Los nombres públicos no llevan prefijo DEMO.

## Risks / Trade-offs

- Publicar sin la migración nueva no encola correo; el resto del cambio de estado sigue. Lecturas de necesidades también caen a solo pledges si aún no existen las líneas.
- El QR es versión 1, máscara 0. El código humano es la fuente de verdad de la recepción.
- La distribución no mueve inventario por beneficiario; solo registra cantidad distribuida por necesidad.

## Migration Plan

Aplicar `202612050005_material_tracking.sql` y volver a correr la semilla Testnet para los puntos de Liberia. No hay backfill de pledges. Revertir es dejar de usar las rutas nuevas; las tablas pueden quedar.

## Open Questions

Ninguna para este corte. SMTP real queda para cuando exista un proveedor y un opt-in verificado.
