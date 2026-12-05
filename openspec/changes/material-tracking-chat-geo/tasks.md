## 1. Datos y helpers

- [x] 1.1 Migración de puntos, contribuciones, paquetes, eventos, distribución, chat, preferencias y `mail_outbox`, sin borrar `material_pledges`.
- [x] 1.2 Helpers de código público, cantidades de aporte/paquete/distribución, QR de etiqueta y match de correo geo.

## 2. API

- [x] 2.1 Puntos, aporte multi-línea, paquetes, consulta por código, recepción `FOR UPDATE`, distribución y chat.
- [x] 2.2 Preferencias geo en perfil y correo sandbox al publicar, sin tumbar el cambio de estado si falta la tabla.
- [x] 2.3 Transparencia y cobertura incluyen cantidad distribuida. Los pledges viejos siguen en la disponibilidad.

## 3. Web y semilla

- [x] 3.1 Aportar varios ítems, etiquetas imprimibles, seguimiento, recepción por código, chat y preferencias en Mi cuenta.
- [x] 3.2 Semilla de puntos de Liberia (`demo=true`) y pruebas de los helpers.

## 4. Verificación

- [x] 4.1 Tests de cantidades/códigos y evidencia en `.agents/evidence/material-tracking-20261205/`.
