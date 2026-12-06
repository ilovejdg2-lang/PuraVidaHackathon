# Google Cloud / OAuth (Auth.js)

Google OAuth requiere un proyecto en Google Cloud (GCP) para el client id/secret
y la pantalla de consentimiento. El nivel gratuito alcanza para desarrollo y
preview.

Auth.js también puede usar **GitHub**. Ambos proveedores pueden coexistir.
Google y GitHub son identidades **separadas**: el mismo correo no fusiona
perfiles, donaciones ni permisos.

La billetera **Cavos** es independiente de este login de aplicación.

## Configurar (consola)

1. Crear o reutilizar un proyecto GCP (sin activar facturación si no hace falta).
2. Google Auth Platform → **Información de la marca** (nombre real del producto,
   p. ej. PuraVida / Humanitarian Platform) y email de soporte.
3. **Público**: externo + usuarios de prueba mientras el consentimiento esté en
   *Testing*.
4. **Clientes** → crear cliente OAuth tipo **Aplicación web**.
5. Scopes mínimos: `openid`, `email`, `profile` (Auth.js los pide por defecto).
6. Guardar `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` solo en secretos locales y
   en Vercel **Preview** (nunca en git ni en `NEXT_PUBLIC_*`).

## Redirect URIs (exactas — Google no admite comodines)

Registrar cada origen que uses, por ejemplo:

- Local: `http://localhost:3000/api/auth/callback/google`
- Preview estable de esta feature (alias de rama Vercel), p. ej.
  `https://puravida-hackathon-git-feat-integracion-desplie-ec895f-una-6667.vercel.app/api/auth/callback/google`

No uses `https://*-….vercel.app/...`. Si el dominio de preview cambia, añadí
la URI exacta nueva sin borrar las existentes. No registres ni cambies
Production aquí salvo decisión explícita.

Authorized JavaScript origins (mismo host, sin path):

- `http://localhost:3000`
- `https://puravida-hackathon-git-feat-integracion-desplie-ec895f-una-6667.vercel.app`

## Variables

| Nombre | Dónde |
| --- | --- |
| `AUTH_GOOGLE_ID` | Vercel Preview (+ `.env.local` local) |
| `AUTH_GOOGLE_SECRET` | Vercel Preview (+ `.env.local` local) |
| `AUTH_GITHUB_*` | se conservan |
| `AUTH_SECRET` | compartido web + API |

Tras guardar en Vercel Preview, redesplegá la feature para que Auth.js exponga
el proveedor en `GET /api/auth/providers`.
