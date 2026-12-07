---
rendering: static
title: Migraciones materiales
description: SQL y scripts para necesidades materiales y seguimiento (paquetes, chat, geo mail).
---

# Migraciones materiales

Aplicar **después** de campañas / identidad. Orden:

| Archivo | Qué agrega |
| --- | --- |
| `supabase/migrations/202612050003_material_needs.sql` | Necesidades materiales, pledges, puntos base |
| `supabase/migrations/202612050005_material_tracking.sql` | Contributions, packages, chat, geo prefs, `mail_outbox` |

## Scripts locales

Si el entorno ya tiene `PROVISION_DATABASE_URL` (o el script del repo):

```bash
node apps/api/scripts/apply-material-tracking-migration.mjs
node apps/api/scripts/seed-testnet-emergencies.mjs
```

El seed de emergencias Testnet incluye puntos ilustrativos en Liberia (`demo=true`: entrega y compra local).

## Con psql directo

```bash
psql "$PROVISION_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/202612050003_material_needs.sql
psql "$PROVISION_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/202612050005_material_tracking.sql
```

## Verificación mínima

- `GET /v1/campaigns/:id/needs` — filas materiales + cobertura (comprometido / recibido / distribuido / restante).
- `GET /v1/campaigns/:id/material-points` — puntos de entrega y compra.
- Vitest: `pnpm --filter @humanitarian-platform/api exec vitest run src/materials/materials.spec.ts`
