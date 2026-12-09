## ADDED Requirements

### Requirement: Sesión y perfil persistente
Backend 1 MUST resolver al usuario por el sub de un JWT Supabase vigente y consultar su estado en cada operación protegida.

#### Scenario: Primer acceso concurrente
- **WHEN** el cliente envía dos solicitudes válidas de perfil
- **THEN** ambas MUST devolver el mismo UUID y existir una única fila.

#### Scenario: Sesión o perfil inválido
- **WHEN** el JWT caducó o su firma, audiencia o emisor son inválidos
- **THEN** Nest MUST devolver 401.
- **WHEN** el titular de un JWT válido está suspendido
- **THEN** Nest MUST devolver 403.

### Requirement: Directorio y gestión institucional
Backend 1 MUST publicar solo instituciones verificadas y auditar los cambios institucionales en la misma transacción.

#### Scenario: Suspensión con fallo de auditoría
- **WHEN** falla la inserción del evento de suspensión
- **THEN** PostgreSQL MUST conservar el estado anterior.

#### Scenario: Precarga de demostración
- **WHEN** el administrador repite la precarga de Guanacaste
- **THEN** las instituciones y las asignaciones MUST conservar sus identificadores.

### Requirement: Autorización por recurso
Backend 2 MUST proporcionar al servicio de identidad el ámbito del recurso leído desde almacenamiento y usar el actor autenticado.

#### Scenario: Doble membresía
- **WHEN** un representante del proveedor intenta aprobar una entrega asignada a ese proveedor actuando como miembro de la ONG
- **THEN** la política MUST denegar la aprobación.

### Requirement: Verificación y designación de billetera
Backend 1 MUST verificar control de la G-address y separar la prueba de la disponibilidad en Testnet.

#### Scenario: Dos identidades reclaman la misma dirección
- **WHEN** llegan dos pruebas válidas concurrentes de usuarios diferentes
- **THEN** solo un titular MUST quedar vinculado a esa dirección y red.

#### Scenario: Revocación de representante
- **WHEN** se revoca la membresía después de designar la billetera
- **THEN** la consulta interna para Backend 3 MUST dejar de ofrecer esa designación.

#### Scenario: Cuenta sin fondos o red inaccesible
- **WHEN** Horizon reporta cuenta inexistente o no puede responder
- **THEN** la consulta MUST distinguir unfunded de unknown y conservar la prueba de clave.

### Requirement: Pantalla de cuenta sin internals ni formularios no soportados
El frontend (`apps/web/app/cuenta/AuthScreen.tsx`) MUST presentar únicamente el flujo de autenticación soportado (OAuth Google) y NO exponer detalles internos de implementación/configuración al usuario final.

#### Scenario: Sesión ausente
- **WHEN** se renderiza la pantalla de cuenta sin sesión
- **THEN** SHALL mostrarse solo "Continuar con Google" y una nota no-técnica
- **AND** SHALL NO mostrarse campos de correo/contraseña/registro/recuperación.

#### Scenario: Google sin configurar
- **WHEN** `googleAuthReady === false`
- **THEN** el botón SHALL estar deshabilitado y SHALL mostrarse un mensaje breve sin nombres de variables de entorno ni detalles de Auth.js.

#### Scenario: Fallo real al continuar con Google
- **WHEN** `signIn("google")` falla por un error de red
- **THEN** SHALL mostrarse el error en un `Alert` de error.
