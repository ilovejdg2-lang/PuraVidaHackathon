# Render — API NestJS

- `render.yaml` — blueprint del servicio web (`apps/api`, runtime node, `node dist/main`).
- `DATABASE_URL` apunta a Neon (Postgres) — preferir rol `resq_app` en runtime.
- `SUPABASE_*` solo si custody evidence storage sigue en Supabase; **auth es Auth.js**.
- `AUTH_SECRET` compartido con Vercel.
- Preview aislado: servicio separado (p. ej. `puravida-api-preview`) en branch
  `feat/integracion-despliegue-pruebas`; no reusar el servicio de Production.

## Env (API)

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Neon runtime (`resq_app`) |
| `DATABASE_SSL_CA` | CA PEM (preferido) |
| `DATABASE_SSL_INSECURE` | Solo preview/claim si falta CA (`1`) |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | custody storage legacy |
| `AUTH_SECRET` | Auth.js (compartido con Vercel) |
| `TRUSTLESS_WORK_API_KEY` | Trustless Work |
| `WEB_ORIGIN` | CORS (URL preview Vercel) |
