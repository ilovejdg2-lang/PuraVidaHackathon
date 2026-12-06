## Diseño

- `infra/README.md`: mapa + flujo de secretos + nota rootDirectory de Vercel.
- `infra/vercel/`, `infra/render/`, `infra/neon/`, `infra/auth/`, `infra/gcp/`.
- Env cross-service: `AUTH_SECRET` compartido; `DATABASE_URL` (Neon) en Render;
  `NEXT_PUBLIC_API_URL` en Vercel; OAuth GitHub (primero) / Google (GCP después).
- Neon branching: `neonctl` + helper `branch.sh` + guía; OpenTofu para crear el proyecto.
