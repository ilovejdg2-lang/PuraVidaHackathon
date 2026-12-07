---
rendering: static
title: Capa de adapters de datos (port/adapter)
description: Hallazgo 2026-12-05 — patrón port/adapter en donations.
---

# Capa de adapters de datos (patrón port/adapter)

- Se introdujo el patrón en el contexto canónico **donations**:
  `apps/api/src/donations/repository.ts` (puerto) + `postgres.repository.ts` (adapter).
- Todo el SQL nativo de Postgres (`pg_advisory_xact_lock`, `hashtextextended`,
  `::uuid`/`::text`, `jsonb`, `interval`) vive dentro del adapter. El dominio depende
  de la interfaz.
- Inventario de contextos pendientes de migrar: `identity`, `custody`, `materials`,
  `campaigns`. Ver `docs/engineering/adapters.md`.
