# Google Cloud / OAuth

Google OAuth **requiere** un proyecto de Google Cloud (GCP) para crear credenciales
OAuth (client_id/secret) y la pantalla de consentimiento. Es gratuito.

Mientras se crea el proyecto GCP, se usa **GitHub OAuth** en Auth.js.

## Pendiente (cuando exista el proyecto)

1. Crear proyecto GCP (gratuito).
2. Configurar *OAuth consent screen* (nombre + email).
3. Crear *OAuth Client ID* (Web) → obtener `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`.
4. Registrar **authorized redirect URIs**:
   - Producción: `https://<dominio>/api/auth/callback/google`
   - Previews Vercel: wildcard `https://*-<proyecto>.vercel.app/api/auth/callback/google`
5. (Opcional) Terraform/`gcloud` para provisionar el proyecto de forma reproducible.
