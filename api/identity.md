# Identidad de ResQ Network

## Arranque
Desde el worktree de la rama, usar Node ≥24.9 y pnpm 11.1.2. Ejecutar `pnpm install --frozen-lockfile`. Aplicar la migración de `supabase/migrations` a la base del proyecto Supabase con su herramienta de migraciones o con `psql "$PROVISION_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/202612030001_identity.sql` en una base nueva con Supabase Auth. Crear un login de aplicación mediante el administrador PostgreSQL, asignarle únicamente el rol resq_api y usar su cadena de conexión para DATABASE_URL. Mantener resq fuera de los esquemas expuestos por la Data API.

Configurar Google en Supabase Auth, la URL de callback que indique Supabase en Google y la URL de retorno del frontend (/cuenta) en la lista de redirecciones de Supabase. El proyecto debe emitir access tokens ES256. En el entorno de desarrollo de Cavos registrar el emisor de Supabase (URL del proyecto seguida de /auth/v1), su endpoint /.well-known/jwks.json relativo al emisor y audiencia authenticated. Mantener estable el App ID y el appSalt resq-network.

| Proceso | Variables |
|---|---|
| Nest | DATABASE_URL, SUPABASE_URL, WALLET_DOMAIN, WEB_ORIGIN y opcionalmente PORT (3001 por defecto) |
| Next | NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_CAVOS_APP_ID, NEXT_PUBLIC_API_URL (por defecto http://localhost:3001) |
| Aprovisionamiento | PROVISION_DATABASE_URL y UUID de auth.users indicados abajo |

Exportar las variables en el proceso correspondiente. WALLET_DOMAIN identifica al sitio que solicita la vinculación, por ejemplo localhost:3000 en desarrollo. Las variables NEXT_PUBLIC se fijan al compilar Next. En la raíz, ejecutar `pnpm typecheck`, `pnpm build` y `pnpm dev`. Abrir /cuenta, entrar con Google y seleccionar Verificar billetera. La G-address se obtiene en cliente aunque Nest esté apagado. La verificación del vínculo requiere la API.

## Cambio a sujetos UUID v5 (Auth.js)

Auth.js (v5) mapea el id crudo del proveedor OAuth (p. ej. el id numérico de
GitHub) a un UUID v5 estable (`authjsProfileId` en `packages/shared`) antes de
insertar en `auth.users` + `resq.profiles`. Cada par `provider:subject` es una
identidad distinta; el mismo correo en Google vs GitHub **no** fusiona perfiles.

**Impacto de migración (deuda conocida):** los perfiles/sesiones existentes que
fueron creados con el id numérico del proveedor como `profiles.id` quedan
huérfanos tras este cambio — el nuevo login genera un UUID v5 distinto y crea un
perfil nuevo en lugar de reenlazar el anterior. No se implementa re-mapeo
automático (no hay una tabla de transición id-numérico → UUID); para bases de
demostración se asume que se recrean perfiles. Si se necesita preservar perfiles
existentes, se debe ejecutar un script manual de migración que recalcule
`authjsProfileId(provider, providerUserId)` y actualice `resq.profiles.id` antes
del primer login posterior al cambio.

## Identidades de la demo
Crear cinco usuarios distintos en el proyecto de prueba y obtener sus UUID de auth.users. En la raíz ejecutar los comandos con el rol de aprovisionamiento. La cuenta de Nest no necesita estos permisos.

1. Exportar RESQ_ADMIN_ID y ejecutar `node apps/api/scripts/provision.mjs bootstrap`.
2. Exportar RESQ_AUTHORITY_ID, RESQ_NGO_ID, RESQ_SHELTER_ID y RESQ_SUPPLIER_ID; ejecutar `node apps/api/scripts/provision.mjs demo`. Repetir usa los mismos identificadores y conserva las revocaciones.
3. Usar GET /v1/organizations y GET /v1/suppliers para obtener las instituciones ficticias. La relación representante–institución se consulta mediante GET /v1/me con el bearer del propio usuario.

## Operaciones administrativas

### Alta de organización de prueba (MVP Testnet)

Aplicar `supabase/migrations/202612050007_demo_organization_onboarding.sql` antes de habilitar el botón en la web. Un usuario con sesión de Google y perfil activo puede llamar a `POST /v1/me/demo-organization` con `{ "name": "Mi ONG" }` desde `/cuenta`. La API crea en una transacción una ONG marcada `is_demo=true`, nombre `[Demo Testnet] …`, estado `verified` (solo para que funcionen las políticas actuales de campañas en Testnet), y una membresía `operator` para **ese mismo usuario**. No concede `platform_admin`, no requiere Cavos y devuelve la misma organización si se repite la solicitud. Si se suspende la organización o se revoca la membresía, no las reactiva. El estado `verified` de estas ONG no certifica su identidad real; no usar este onboarding abierto para aceptar fondos Mainnet.

POST /v1/admin/changes requiere el token de un administrador activo. El cuerpo incluye reason y change. Se devuelve id de la entidad afectada. Ejemplo para designar la billetera de un representante activo, ya verificada desde /cuenta:

```json
{"reason":"Designación para la demo de alimentos","change":{"op":"designate","org":"<uuid-organización>","user":"<uuid-representante>","wallet":"<uuid-billetera>"}}
```

| op | Campos de change |
|---|---|
| create | name, kind y categories. Los proveedores requieren categorías. |
| status | org y status (pending, verified o suspended) |
| member | org, user, role (operator o viewer) y active |
| profile | user y active |
| designate | org, user y wallet |

Cada cambio se registra en resq.audit con actor, motivo, acción y entidad. Para rastrear el historial, consultar por subject ordenado por occurred_at e id. La cuenta de aplicación solo puede insertar y leer eventos.

## Preferencias geo (avisos)

`PATCH /v1/me/geo-prefs` guarda país/subdivisiones y correo para avisos. Al publicar una campaña, materiales puede insertar filas `mail_outbox` sandbox — **sin SMTP**. Ver [materiales](./materials) y [how-to](../docs/how-to/materials/index).

## Contratos para integración
Backend 2 importa IdentityModule y resuelve el sujeto con SupabaseSession.subject. Dentro de IdentityDatabase.transaction carga y bloquea su recurso, construye ResourceScope con las organizaciones y el autor persistidos y llama a IdentityService.requireAccess con el mismo cliente PostgreSQL antes de modificar el recurso. Para una necesidad nueva, la organización de reporte debe pertenecer al ámbito autorizado de la operación. Para aprobar se requieren la institución responsable, el proveedor asignado y el autor de la entrega. Una membresía revocada o de solo lectura no habilita la operación.

Backend 3 llama internamente a designatedWallet(org, user, 'testnet'). Las respuestas incluyen la dirección designada y accountState (funded, unfunded, unknown). Funded acredita existencia de cuenta. Backend 3 comprueba la trustline, el saldo utilizable y las direcciones del contrato al operar.

## Pruebas y evidencia
- `pnpm --filter @humanitarian-platform/api test` ejecuta la matriz de políticas y el vector Ed25519 con prefijo y longitud obtenidos de Cavos 0.7.0.
- Para ejecutar la integración completa, usar una base vacía en un **clúster PostgreSQL desechable y exclusivo**. La fixture crea auth.users mínimo, roles locales, aplica la migración y usa un login que hereda resq_api. Exportar IDENTITY_TEST_DATABASE_URL al clúster de prueba y ejecutar `pnpm --filter @humanitarian-platform/api test:e2e`. Para repetir desde cero usar un clúster nuevo. La suite levanta un emisor JWKS local con clave ES256 efímera.
- Probar en el entorno de equipo inicio, cierre y reingreso con Google, comprobar la misma G-address y firmar un desafío real. Con Backend 2 y Backend 3 disponibles, recorrer necesidad de 200 paquetes → entrega → recepción → aprobación y comprobar el hash de Testnet del aporte con Nest detenido.

## Evidencia de la rama
La compilación y el desarrollo de Next usan Webpack. En el worktree Windows, el navegador quedó esperando la hidratación de /cuenta con Turbopack; en la compilación Webpack, Chrome llegó a la solicitud OAuth con retorno a /cuenta. La prueba interceptó la navegación al proveedor. La sesión real de Google y la firma de un dispositivo figuran como pendientes en OpenSpec.

En un clúster PostgreSQL desechable se ejecutaron la migración, el aprovisionamiento repetido y la suite con un rol de aplicación restringido. La prueba de firma usa el formato de bytes del kit 0.7.0. La consulta de cuenta ausente se comprobó con una respuesta Horizon 404 simulada.
