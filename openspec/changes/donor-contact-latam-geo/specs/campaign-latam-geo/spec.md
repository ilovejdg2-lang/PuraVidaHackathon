## Purpose

Asocia cada campaña humanitaria a un país LatAm (y subdivisión opcional) y define qué países o cantones pueden ayudar, para filtrar el mapa del donante sin romper coordenadas ni transparencia.

## ADDED Requirements

### Requirement: Campaign stores emergency country and optional subdivision

Cada campaña MUST almacenar un `countryCode` ISO de la emergencia y, opcionalmente, una subdivisión administrativa (`subdivisionCode` + `subdivisionLabel`). Las coordenadas `latitude`/`longitude` existentes MUST seguir siendo válidas y no se eliminan.

#### Scenario: Crear campaña con país y cantón CR

- **WHEN** un operador crea una campaña en Costa Rica y elige un cantón del catálogo MVP
- **THEN** la campaña MUST persistir `countryCode=CR`, el código y la etiqueta del cantón, y las coordenadas si se confirman

#### Scenario: Campaña en país LatAm sin subdivisión

- **WHEN** un operador crea una campaña en un país LatAm distinto de CR
- **THEN** el sistema MUST aceptar solo el país (subdivisión nula) sin exigir cantones

### Requirement: Campaign declares who can help

Una campaña MUST permitir a la organización declarar `helperCountries` (lista de códigos ISO LatAm) y, opcionalmente, `helperSubdivisions` restringidas dentro de un país ayudante (p. ej. cantones CR). Si `helperCountries` está vacío, el sistema MUST interpretar que cualquier país del catálogo puede ayudar (sin filtro por país donante), salvo que se documente lo contrario en la API pública.

#### Scenario: Restringir ayuda a CR y un cantón

- **WHEN** la organización guarda `helperCountries=["CR"]` y una lista de cantones helper
- **THEN** solo donantes cuyo país de perfil es CR (y, si hay restricción de subdivisión, cuyo cantón/perfil aplica según reglas MVP) MUST considerarse elegibles en el filtro «quién puede ayudar»

#### Scenario: Varios países LatAm pueden ayudar

- **WHEN** la organización selecciona varios códigos ISO LatAm como helpers sin subdivisions
- **THEN** el filtro por país donante MUST incluir campañas donde el `countryCode` del perfil esté en esa lista

### Requirement: Map and list support country and donorCountry filters

El listado/mapa público MUST aceptar query params `country` (país de la emergencia) y `donorCountry` (país del perfil del donante para «quién puede ayudar»), además de los filtros existentes. La UI MUST ofrecer «ver todas» para omitir el filtro por país donante.

#### Scenario: Filtrar por país de emergencia

- **WHEN** el usuario elige un país de emergencia en el mapa
- **THEN** solo campañas con ese `countryCode` MUST aparecer en el resultado

#### Scenario: Filtrar por país del donante

- **WHEN** el donante aplica filtro `donorCountry` con su país de perfil
- **THEN** el sistema MUST devolver campañas cuyo conjunto de helpers incluye ese país (o helpers vacíos = abierto)

#### Scenario: Ver todas las emergencias

- **WHEN** el usuario elige «ver todas» (sin `donorCountry`)
- **THEN** el listado MUST no filtrar por país del donante

### Requirement: Transparency and coordinates remain intact

Las APIs y vistas de transparencia (Módulo 6) MUST seguir funcionando con las campañas existentes; añadir geo/helpers MUST NOT romper lecturas de progreso, aportes confirmados ni el par lat/lng.

#### Scenario: Campaña legacy sin geo de país

- **WHEN** una campaña creada antes de esta migración se consulta en transparencia o mapa
- **THEN** el sistema MUST seguir exponiendo lat/lng y datos de transparencia; el país puede ser nulo hasta que se actualice la campaña
