# Render — API NestJS

- `render.yaml` — blueprint del servicio web (`apps/api`, runtime node, `node dist/main`).
- `DATABASE_URL` apunta a Neon (Postgres).
- `SUPABASE_URL` sigue siendo necesario mientras el auth no migre de Supabase.
- `AUTH_SECRET` compartido con Vercel.

## Env (API)

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Neon o Supabase postgres |
| `DATABASE_SSL_CA` | CA PEM (Neon pooled/paid) |
| `SUPABASE_URL` | temporal: auth |
| `AUTH_SECRET` | Auth.js (compartido) |
| `TRUSTLESS_WORK_API_KEY` | Trustless Work |
| `WEB_ORIGIN` | CORS (dominio Vercel) |
