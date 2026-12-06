# Evidencia — subordinate `shared-tests`

**Fecha:** 2026-12-05
**Worktree:** `.agents/worktrees/shared-tests` (rama `shared-tests`, base `15dac7e`)
**Rol:** implementer (opencode) · **Modo:** direct
**Contrato:** `.agents/worktrees/shared-tests/subordinate-shared-tests.md`

## Objetivo cumplido

Tests de `packages/shared` para los módulos del alcance:
`money.ts`, `trustless-work.ts`, `qr-label.ts`, `materials.ts`, `geo-mail.ts`,
`latam-geo.ts`, `transparency.ts`, `campaigns.ts`. Paquete con build verde.

## Cambios

| Archivo | Cambio |
| --- | --- |
| `packages/shared/package.json` | scripts `test` / `test:watch` (Vitest) + `devDependencies.vitest@^4.1.2` |
| `packages/shared/vitest.config.ts` | nuevo — config Vitest (`globals: true`, `include: ["test/**/*.spec.ts"]`) |
| `packages/shared/test/money.spec.ts` | nuevo — cobertura `money.ts` |
| `packages/shared/test/trustless-work.spec.ts` | nuevo — cobertura `trustless-work.ts` |
| `packages/shared/test/qr-label.spec.ts` | nuevo — cobertura `qr-label.ts` |
| `packages/shared/test/materials.spec.ts` | nuevo — cobertura `materials.ts` |
| `packages/shared/test/geo-mail.spec.ts` | nuevo — cobertura `geo-mail.ts` |
| `packages/shared/test/latam-geo.spec.ts` | nuevo — cobertura `latam-geo.ts` |
| `packages/shared/test/transparency.spec.ts` | nuevo — cobertura `transparency.ts` |
| `packages/shared/test/campaigns.spec.ts` | nuevo — cobertura `campaigns.ts` |
| `docs/engineering/testing.md` | nuevo — documenta stack, comandos y cobertura de `packages/shared` |
| `README.md` | referencia a `docs/engineering/testing.md` en "Documentación de hallazgos" |
| `pnpm-lock.yaml` | lockfile actualizado por `pnpm install` (vitest en `packages/shared`) |

## Fuera de alcance (no tocado)

- `apps/*` sin cambios.
- `contracts/*` sin cambios.
- `packages/shared/src/**` sin cambios (solo se agregaron tests/config).

## Verificación

Gates del paquete `@humanitarian-platform/shared` (todos verdes):

```
$ pnpm --filter @humanitarian-platform/shared test
  Test Files  8 passed (8)
  Tests  114 passed (114)

$ pnpm --filter @humanitarian-platform/shared build      # tsc -p tsconfig.json   OK
$ pnpm --filter @humanitarian-platform/shared typecheck   # tsc --noEmit           OK
$ pnpm --filter @humanitarian-platform/shared lint        # eslint .               OK
```

### Notas de verificación

- El build (`tsc -p tsconfig.json`) solo compila `src/`; los tests no se emiten
  a `dist/` y no afectan el empaquetado.
- Se corrigieron dos supuestos erróneos del primer intento (ambos verificados
  contra el comportamiento real):
  1. `address()`: el alfabeto base32 Stellar usa `[A-Z2-7]`, así que `"O"` es
     válido; se usa una minúscula para provocar el fallo.
  2. `amount("0")` pasa el regex pero lanza `"fuera del rango seguro"`, no el
     mensaje de decimal.

## Comandos ejecutados

```bash
pnpm install --reporter=append-only
pnpm --filter @humanitarian-platform/shared test
pnpm --filter @humanitarian-platform/shared build
pnpm --filter @humanitarian-platform/shared typecheck
pnpm --filter @humanitarian-platform/shared lint
```

Logs: `/tmp/opencode/shared-install.log`, `shared-test.log`, `shared-test2.log`,
`shared-build.log`, `shared-typecheck.log`, `shared-lint.log`, `shared-final-gates.log`.
