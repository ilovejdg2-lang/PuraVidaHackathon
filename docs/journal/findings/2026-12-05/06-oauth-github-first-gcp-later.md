---
rendering: static
title: OAuth: GitHub primero, Google/GCP después
description: Hallazgo 2026-12-05 — decisión OAuth y dependencia de GCP.
---

# OAuth: GitHub primero, Google/GCP después

- **Google OAuth requiere sí o sí un proyecto Google Cloud (GCP)** para crear las
  credenciales OAuth (client_id/secret) y la pantalla de consentimiento. Es gratuito,
  pero inevitable si se quiere login de Google.
- **Decisión:** mientras se genera el proyecto GCP, usar **GitHub OAuth** con Auth.js
  (no requiere GCP).
- **Previews de Vercel:** Google OAuth no acepta redirect URIs dinámicos; si se usa
  Google, registrar wildcard
  `https://*-<proyecto>.vercel.app/api/auth/callback/google`.
