# Subordinate — Auth.js v5 + GitHub (respin sobre dev actual)

**Repo/worktree:** `.agents/worktrees/authjs-v2`, rama `authjs-v2` (base `origin/dev`).
**Rol:** implementer (opencode). **Modo:** direct.

## Contexto / referencia
- Hubo una migración previa (rama `authjs-github`) cuya **evidencia y diseño** están en
  `.agents/worktrees/authjs-github/evidence-authjs-github.md`. Úsala como referencia
  de decisión (JWT codec, callbacks, rutas). **No** rebases esa rama; implementa fresco aquí.
- `dev` ya tiene el **puerto `SessionSubject`** (`apps/api/src/identity/session.port.ts`)
  y config inyectada (`SessionVerifierConfig`, token `SESSION_VERIFIER_CONFIG`), con
  `SupabaseSession extends SessionSubject`. La nueva implementación debe encajar ahí.

## Objetivo
Reemplazar el auth de Supabase en `apps/web` por **Auth.js v5** con **GitHub**, y que
`apps/api` verifique las sesiones **implementando `SessionSubject`**:

### Web (`apps/web`)
- Auth.js v5 (`next-auth`/`@auth/nextjs`) + provider GitHub.
- Session strategy **JWT**; codec propio `encode/decode` (HS256 + `AUTH_SECRET`) para
  que el API verifique sin JWKS (ver decisión en la evidencia previa).
- Reemplazar `@supabase/supabase-js` en `src/auth/*` y páginas; preservar el contrato
  de `useSessionProfile` (`session/token/ready/refresh/profile`).

### API (`apps/api`)
- Añadir `AuthJsSession extends SessionSubject` en `apps/api/src/identity/`.
- Registrar `AuthJsSession` como adapter del puerto en `identity.module.ts`, con su
  `SessionVerifierConfig` (issuer/audience/algorithms/requiredClaims según Auth.js).
- Los controllers ya dependen de `SessionSubject`; no cambiar sus imports.

### Env / docs
- Actualizar `.env.auth.example` / `.env.local.example` (AUTH_SECRET, GitHub).
- Actualizar refs a Supabase auth que queden obsoletas.

## Fuera de alcance
- No migrar DB (Neon quedó), no tocar `contracts/`, no tocar CI. No tocar otros contextos.

## Evidencia esperada
- Diff; typecheck (api+web) verde; tests api (>=237) y web (>=28) verdes; build web verde.
- Escribir `evidence-authjs-v2.md` en este worktree.

## Verificación
- Worker verifica typecheck/tests/build; controller corre verificación final.

## Parada
- Ediciones fuera de alcance; romper builds/tests sin resolverlo; ambigüedad de JWT
  (reportar, no improvisar).
