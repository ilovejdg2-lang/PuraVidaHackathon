## Purpose

Permite al donante autenticado con Google guardar y reutilizar teléfono, dirección/ciudad y país de contacto sin introducir login por teléfono.

## ADDED Requirements

### Requirement: Profile exposes contact fields

El sistema MUST exponer en el perfil del actor autenticado los campos de contacto `phone`, `addressCity` y `countryCode` (ISO 3166-1 alpha-2), además de los campos de identidad ya existentes. Los campos vacíos MUST representarse como `null` o ausentes de forma consistente en `GET /me`.

#### Scenario: Perfil sin contacto aún

- **WHEN** un usuario autenticado con Google consulta `GET /me` y nunca guardó contacto
- **THEN** la respuesta MUST incluir el perfil con `phone`, `addressCity` y `countryCode` en `null` (o equivalente vacío documentado) sin exigir login por teléfono

#### Scenario: Perfil con contacto guardado

- **WHEN** el mismo usuario ya tiene contacto persistido
- **THEN** `GET /me` MUST devolver esos valores para reutilizarlos en donativos posteriores

### Requirement: Donor can update contact via PATCH profile

El sistema MUST permitir que el dueño del perfil actualice su contacto mediante un `PATCH` autenticado de perfil. El país MUST validarse contra la lista LatAm (o países listados) del catálogo compartido. No MUST existir autenticación por número telefónico.

#### Scenario: Actualización válida

- **WHEN** el donante envía teléfono, ciudad/dirección y país ISO válidos en el PATCH de perfil
- **THEN** el sistema MUST persistirlos y devolver el perfil actualizado

#### Scenario: País fuera de catálogo

- **WHEN** el donante envía un `countryCode` que no está en el catálogo LatAm compartido
- **THEN** el sistema MUST rechazar la solicitud con error de validación

### Requirement: Progressive contact gate on first donate

La UI de donación MUST solicitar el contacto cuando falte algún campo requerido (teléfono, dirección/ciudad, país) antes de continuar el aporte, y MUST omitir el gate cuando el perfil ya esté completo.

#### Scenario: Primer donativo sin contacto

- **WHEN** el donante inicia un aporte y su perfil no tiene contacto completo
- **THEN** la UI MUST pedir y guardar el contacto (vía API de perfil) antes de continuar el flujo de donación

#### Scenario: Donativo posterior con contacto

- **WHEN** el donante inicia un aporte y el perfil ya tiene contacto completo
- **THEN** la UI MUST reutilizar esos datos sin bloquear el flujo con el formulario de contacto
