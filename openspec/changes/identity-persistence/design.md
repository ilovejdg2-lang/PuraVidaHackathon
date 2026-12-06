## Context
El primer acceso a /v1/me crea el perfil para el sub de Supabase. La membresía, el estado y la designación se leen en PostgreSQL. Supabase verifica Google y firma los tokens con ES256. Cavos valida el mismo token mediante su emisor, audiencia y JWKS. La página de cuenta carga la billetera independientemente de la respuesta de Nest.

## Goals / Non-Goals
La demo representa autoridad, ONG, albergue y proveedor. Las personas afectadas reciben ayuda a través del albergue. El contrato de escrow, la tabla de necesidades, el registro de entregas y el cálculo de cobertura corresponden a los módulos consumidores.

## Decisions
- Las tablas quedan en el esquema privado resq. La aplicación usa un login que hereda resq_api. Migraciones y aprovisionamiento usan una identidad separada.
- La gestión institucional se hace con POST /v1/admin/changes. Las mutaciones administrativas y sus eventos de auditoría comparten transacción. Las designaciones revocadas requieren autorización expresa para reactivarse.
- El adaptador en packages/stellar implementa validación de G-address, firma Ed25519 de Cavos y lectura de Horizon. IdentityModule puede consumir ese adaptador. Los casos de uso no importan el SDK de Stellar.
- Cavos 0.7.0 firma el prefijo UTF-8 de Cavos, el largo decimal de los bytes, un salto de línea y el mensaje. El vector de Vitest procede de prefixedMessageBytes del SDK y una clave de prueba. Las cuentas con firmantes delegados y multisig quedan fuera del MVP.
- El directorio publica nombre, identificador, tipo y categorías. La verificación de control persiste independientemente del estado funded, unfunded o unknown en Horizon. Backend 3 debe comprobar el activo y las condiciones actuales del escrow antes de cualquier pago.

## Risks / Trade-offs
Google OAuth, el entorno de Cavos y las firmas del escrow necesitan credenciales y participantes de prueba. La transferencia real y el hash de confirmación son hitos integrados del equipo. Un usuario suspendido pierde acceso a las operaciones protegidas por Nest, mientras el contrato determina las operaciones que admite directamente en la red.

## Migration Plan
Aplicar la migración mediante Supabase, configurar el login restringido y el entorno de Google y Cavos, aprovisionar los UUID reales de prueba, arrancar Nest y web y ensayar en Testnet. Ver la guía operativa de Backend 1 en api/identity.md. Para retirar la funcionalidad, retirar la vista y las rutas conservando los datos históricos.
