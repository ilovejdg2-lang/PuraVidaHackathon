---
rendering: static
title: Topología de despliegue
description: Hallazgo 2026-12-05 — Vercel + Render + Neon + Auth.js.
---

# Topología de despliegue

| Capa | Plataforma | Nota |
| --- | --- | --- |
| Frontend Next.js | Vercel | Host nativo; previews por PR/branch. |
| Backend NestJS | Render | Corren `node dist/main` tal cual. |
| Base de datos | Neon | Postgres compatible; misma SQL. |
| Auth | Auth.js v5 | Vive en la app Next; el API verifica el JWT (`AUTH_SECRET` compartido). |

Detalle en `docs/how-to/deployment.md`; config en `infra/` (`infra/vercel`, `infra/render`, `infra/neon`, `infra/auth`, `infra/gcp`).
