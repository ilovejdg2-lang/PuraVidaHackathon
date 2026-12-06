## 1. Contexto canónico (donations)

- [x] 1.1 Crear `repository.ts` (puerto) y `postgres.repository.ts` (adapter).
- [x] 1.2 Refactorizar `DonationsService` para depender del puerto.
- [x] 1.3 Registrar el adapter en `donations.module.ts`.

## 2. Verificación

- [x] 2.1 Typecheck de API verde.
- [x] 2.2 Tests (Vitest) y lint verdes.
- [x] 2.3 Build (turbo) verde.

## 3. Extensión

- [ ] 3.1 Migrar `identity`, `custody`, `materials`, `campaigns` al patrón
  (documentado en `docs/engineering/adapters.md`).
