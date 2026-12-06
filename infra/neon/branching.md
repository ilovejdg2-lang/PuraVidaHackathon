# Neon — database branching

Neon permite ramas **copy-on-write** del proyecto (como `git branch` para la DB).
Útil para previews, PRs y entornos aislados.

## CLI

`neonctl` (instalado globalemente). Helper: `infra/neon/branch.sh`.

## Flujo típico por PR

```bash
# 1. autenticar (una vez)
neonctl auth

# 2. crear una rama para el PR (aislada, barata)
neonctl branches create --name pr/<branch>

# 3. usar su connection-string en el entorno de preview/dev
neonctl connection-string pr/<branch>

# 4. al cerrar el PR, borrar la rama
neonctl branches delete <branch-id>
```

## Buenas prácticas

- Una rama por PR/entorno; borrarla al cerrar.
- Verificar migraciones en la rama antes de aplicarlas a `main` (DB).
- Las ramas cuentan para la cuota (free 10 branches/proyecto).
- `DATABASE_URL` de cada entorno apunta a su rama.

## Integración con este repo

- Script: `infra/neon/branch.sh`.
- Provisionamiento del proyecto: `infra/neon/opentofu/` (OpenTofu).
- Templates de env: `infra/neon/.env.example`.
- Caveat de `auth.users` y esquema `auth`: ver `infra/neon/README.md`.
