## ADDED Requirements

### Requirement: Necesidades duales en detalle de campaña

El sistema MUST presentar en el detalle público una sección económica (Donar dinero) y una sección de materiales (Aportar materiales) cuando existan necesidades correspondientes, mostrando «cuánto falta» por ítem con unidades explícitas.

#### Scenario: Campaña con ambas vías

- **WHEN** una campaña activa tiene necesidad económica y al menos una material
- **THEN** la UI SHALL mostrar ambas secciones sin mezclar unidades de dinero y de materiales

#### Scenario: Solo materiales

- **WHEN** una campaña tiene necesidades materiales y no admite donaciones económicas
- **THEN** la UI SHALL ofrecer aporte material y explicar por qué el dinero no está disponible si aplica

### Requirement: Transparencia de materiales

El sistema MUST exponer en el payload público de transparencia una sección de materiales con solicitado, comprometido, recibido y restante por ítem, sin contactos privados y sin afirmar verificación en Stellar para materiales.

#### Scenario: Visitante de transparencia

- **WHEN** un visitante abre transparencia de una campaña con necesidades materiales
- **THEN** el sistema SHALL listar cobertura por ítem y conservar la sección de dinero sin cambios de semántica on-chain

### Requirement: Semilla Testnet realista

El sistema MUST sembrar emergencias de Costa Rica con nombres plausibles, organización realista, mezcla de necesidades económicas y materiales, y estados de escrow honestos; MUST marcar filas con bandera interna `demo` sin prefijo DEMO en el nombre público.

#### Scenario: Semilla idempotente

- **WHEN** el script de semilla Testnet se ejecuta dos veces
- **THEN** no SHALL duplicar campañas ni necesidades y SHALL actualizar en sitio

### Requirement: Aviso de entorno de pruebas

El sistema MUST mostrar un aviso discreto «Entorno de pruebas · Stellar Testnet» en la UI del sitio.

#### Scenario: Primera vista

- **WHEN** un visitante carga cualquier página con el encabezado del sitio
- **THEN** el aviso de Testnet SHALL ser visible sin ocultar la marca
