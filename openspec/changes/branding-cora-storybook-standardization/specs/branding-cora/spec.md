## ADDED Requirements

### Requirement: Documentación del branding CORA

La capability `branding-cora` MUST documentar el estado establecido del branding CORA como base del design system: paleta `color.brand.*`, tipografías Anton/Inter, `brandedTheme.ts` activo, `grayscaleTheme.ts` histórico, y tokens SSOT en `tokens.json`.

#### Scenario: Referencia del design system

- **WHEN** un consumidor consulta la capability `branding-cora`
- **THEN** SHALL encontrar la paleta CORA, las tipografías, el tema activo (`brandedTheme.ts`), el tema histórico (`grayscaleTheme.ts`) y la referencia SSOT en `tokens/tokens.json`

### Requirement: Coherencia SSOT

La capability MUST garantizar que los consumidores (holocron-tokens.css, mui-palette.json, docs.json → colors, tokens/README.md) se derivan de `tokens/tokens.json` y que el `pnpm tokens:check` no reporta drift.

#### Scenario: Drift de tokens

- **WHEN** se ejecuta `pnpm tokens:check`
- **THEN** el sistema SHALL reportar consistencia o señalar la divergencia (sin mergear en silencio)
