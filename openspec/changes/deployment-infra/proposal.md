## Why

La configuración de plataformas estaba dispersa y sin un lugar canónico. Se define
la topología de despliegue (Vercel + Render + Neon + Auth.js) y una capa `infra/`
para el provisionamiento y secretos.

## What Changes

- Nueva capa `infra/`: `vercel`, `render`, `neon`, `auth`, `gcp` con config, README
  y `.env.example`.
- Topología y env cross-service en `docs/how-to/deployment.md`.
- Auth: Auth.js v5 con **GitHub primero**; Google/GCP documentado como siguiente paso.
- Neon: CLI `neonctl`, database branching (`branch.sh`, `branching.md`) y scaffold de
  provisionamiento OpenTofu (`infra/neon/opentofu/`).

## Capabilities

### New Capabilities

- `deployment-infra`: provisionamiento y topología de despliegue.

## Impact

No cambia código de aplicación ni SQL. Agrega config/plantillas y documentación.
