## ADDED Requirements

### Requirement: Setup de Storybook con taxonomía atomic pillar-first

El sistema MUST configurar Storybook en `apps/web` usando una taxonomía atomic pillar-first, con títulos de story de la forma `<Pillar>/<AtomicLevel>/<Component>`.

#### Scenario: Storybook presente

- **WHEN** ya existe `.storybook/`
- **THEN** el sistema SHALL auditar la taxonomía y realinear títulos, sin re-inicializar

#### Scenario: Storybook ausente

- **WHEN** no existe `.storybook/`
- **THEN** el sistema SHALL inicializar Storybook con el gestor de paquetes detectado

### Requirement: Tokens CORA como fuente única del design system

El sistema MUST derivar las stories de Foundations (`Platform/Foundations/Colors|Typography|Spacing|Radius`) de los valores reales de `tokens/tokens.json` vía el tema (por ejemplo `brandedTheme.ts`), sin hex hardcodeados.

#### Scenario: Paleta CORA

- **WHEN** se renderiza la story de Colors
- **THEN** SHALL mostrar los valores reales de `color.brand.*` (terracota, marfil, negro, arcilla, etc.) resueltos desde el tema

### Requirement: Interaction testing con play functions

El sistema MUST usar `@storybook/test` (play functions) para simular interacciones y validar estado/DOM en las stories.

#### Scenario: Interacción de un componente

- **WHEN** una story define una `play` function
- **THEN** el sistema SHALL ejecutarla tras renderizar y permitir debug en el panel Interactions

### Requirement: Validación con Playwright

El sistema MUST integrar Playwright para el test runner de Storybook y para pruebas e2e, incluyendo generación de locators resilientes.

#### Scenario: Test runner de Storybook

- **WHEN** ` se ejecuta el test runner
- **THEN** el sistema SHALL verificar que todas las stories renderizan sin errores y que las assertions de `play` pasan

### Requirement: Enforcement de título de stories

El sistema MUST proveer un mecanismo (hook o CI) que bloquee stories cuyo `title:` no coincida con la taxonomía atomic del path.

#### Scenario: Título inválido

- **WHEN** una story nueva tiene `title:` que no codifica `<Pillar>/<AtomicLevel>/<Component>`
- **THEN** el sistema SHALL bloquear la escritura (o marcarla como incumplimiento) según la config del hook
