# Evidencia — Auth.js v5 + GitHub (migrar de Supabase auth)

**Contrato:** `.agents/worktrees/authjs-github/subordinate-authjs-github.md`
**Rama:** `authjs-github` (worktree `.agents/worktrees/authjs-github`)

---

## Resumen

Se reemplazó el auth de Supabase de `apps/web` por **Auth.js v5** con proveedor
**GitHub**, y `apps/api` ahora verifica las sesiones de Auth.js. El dominio no
cambia (mismas rutas, mismos códigos de campaña/perfil, misma DB).

## Decisión de JWT (encode/decode) — documentada

Auth.js v5 por defecto **cifra** el token de sesión (JWE) en la cookie. Un API
stateless no puede verificar JWE sin la clave de envoltura. Para que el API lo
valide con `jose` (HS256 + `AUTH_SECRET` compartido), se configuró un codec JWT
explícito:

- `apps/web/src/auth/jwt.ts`: `encodeAuthJwt` / `decodeAuthJwt` con `jose`
  (`SignJWT` / `jwtVerify`, algoritmo `HS256`, firma con `AUTH_SECRET`).
- `apps/web/src/auth/auth.config.ts`: `session.strategy = "jwt"`,
  `jwt.encode` / `jwt.decode` usan ese codec, y `callbacks.session` incrusta el
  JWT firmado como `session.authToken` (la cookie de sesión es httpOnly, el
  cliente no la puede leer; la incrustación en la sesión permite pasar
  `Bearer <token>` a la API).
- `apps/api/src/identity/session.ts` (`AuthJsSession`): verifica el Bearer con
  `jose` HS256 + `AUTH_SECRET`, y devuelve `sub` (id de proveedor) como sujeto.
  Ya no hay fetch remoto de JWKS ni dependencia de `SUPABASE_URL`.

**Consecuencia:** `sub` ya no es un UUID de Supabase sino el id de proveedor
(e.g. id numérico de GitHub). La DB usa `profiles.id` como clave de texto, así
que se acepta cualquier `sub` no vacío. En `identity/controller.ts` se relajó
`user: uuid` → `user: ref` (`z.string()`) en las operaciones de admin
(member/profile/designate); org/wallet siguen siendo UUIDs de DB.

## Cambios

### Web (`apps/web`)
- `package.json`: se quitó `@supabase/supabase-js`, se agregaron
  `next-auth@5.0.0-beta.32` y `jose@6.1.0`.
- `src/auth/auth.config.ts`, `src/auth/auth.ts`, `src/auth/jwt.ts`,
  `src/auth/next-auth.d.ts` (nuevos).
- `app/api/auth/[...nextauth]/route.ts` (nuevo, exporta `handlers`).
- `src/auth/useSessionProfile.ts`: usa `useSession()` de `next-auth/react`;
  mantiene el contrato `session`/`token`/`ready`/`refresh`/`profile`/`notice`.
  `token` = `session.authToken`.
- `src/auth/supabaseBrowser.ts`: eliminado.
- `src/auth/RequireSession.tsx`: sin Supabase; usa `ready`/`session`.
- `src/auth/CavosSessionProvider.tsx`: usa sesión Auth.js; flag renombrado a
  `NEXT_PUBLIC_CAVOS_USE_AUTHJS_JWT`.
- `src/providers/AppProviders.tsx`: envuelve con `<SessionProvider>`.
- `app/cuenta/account.tsx`: sign-in/sign-out con `signIn("github")` /
  `signOut()`; `token` de sesión Auth.js; wallet usa `getToken` → JWT Auth.js.
- `app/cuenta/wallet.tsx`: tipo `Session` de `next-auth` (antes Supabase).
- `app/campanas/[id]/donar/DonationFlow.tsx`, `app/page.tsx`,
  `app/organizacion/campanas/page.tsx`: sin Supabase, sign-in con GitHub.

### API (`apps/api`)
- `src/identity/session.ts`: `SupabaseSession` → `AuthJsSession` (verifica JWT
  Auth.js con `jose` HS256 + `AUTH_SECRET`).
- `src/identity/identity.module.ts` y controllers (identity, campaigns, custody,
  donations, materials, transparency): inyección de `AuthJsSession`.
- `src/identity/controller.ts`: scoreajó `user` en ops de admin (ver arriba).

### Env / docs
- `.env.example`: `AUTH_SECRET`, `AUTH_GITHUB_ID/SECRET`; `SUPABASE_URL` +
  `SUPABASE_SERVICE_ROLE_KEY` solo para almacenamiento de evidencias (custodia);
  se quitaron `NEXT_PUBLIC_SUPABASE_*`.
- `apps/web/.env.example`: `NEXT_PUBLIC_CAVOS_USE_AUTHJS_JWT`; sin ids de
  Supabase.
- `README.md`, `how-to/deployment.md`: refs de auth actualizadas.

## Verificación

| Check | Resultado |
| --- | --- |
| `pnpm --filter @humanitarian-platform/api typecheck` | ✅ exit 0 |
| `pnpm --filter @humanitarian-platform/web typecheck` | ✅ exit 0 |
| `pnpm --filter @humanitarian-platform/api test` | ✅ 7 files / 69 tests |
| `pnpm --filter @humanitarian-platform/web build` | ✅ exit 0 (incluye `ƒ /api/auth/[...nextauth]`) |

Worktree: `packages/shared` y `packages/stellar` se construyeron para que
`tsc` resolviera sus declaraciones (`dist`).

## Archivos tocados (lista)

**Web:** `apps/web/package.json`, `apps/web/.env.example`,
`apps/web/app/api/auth/[...nextauth]/route.ts` (nuevo),
`apps/web/app/cuenta/account.tsx`, `apps/web/app/cuenta/wallet.tsx`,
`apps/web/app/campanas/[id]/donar/DonationFlow.tsx`, `apps/web/app/page.tsx`,
`apps/web/app/organizacion/campanas/page.tsx`,
`apps/web/src/auth/useSessionProfile.ts`, `apps/web/src/auth/RequireSession.tsx`,
`apps/web/src/auth/CavosSessionProvider.tsx`, `apps/web/src/auth/auth.config.ts`
(nuevo), `apps/web/src/auth/auth.ts` (nuevo), `apps/web/src/auth/jwt.ts`
(nuevo), `apps/web/src/auth/next-auth.d.ts` (nuevo),
`apps/web/src/providers/AppProviders.tsx`; eliminado
`apps/web/src/auth/supabaseBrowser.ts`.

**API:** `apps/api/src/identity/session.ts`, `apps/api/src/identity/identity.module.ts`,
`apps/api/src/identity/controller.ts`, `apps/api/src/campaigns/controller.ts`,
`apps/api/src/custody/controller.ts`, `apps/api/src/donations/controller.ts`,
`apps/api/src/materials/controller.ts`, `apps/api/src/transparency/controller.ts`.

**Docs/env:** `.env.example`, `README.md`, `how-to/deployment.md`.

## Incertidumbre restante

- **Compatibilidad runtime Next 16 + next-auth beta.32:** typecheck y build
  verdes (incluye `/api/auth/[...nextauth]`). No se pudo ejecutar el flujo
  OAuth real (requiere OAuth App de GitHub + credenciales). El código sigue la
  integración App Router oficial (route handler).
- **Cavos:** el flag `NEXT_PUBLIC_CAVOS_USE_AUTHJS_JWT` (antes
  `_USE_SUPABASE_JWT`) solo es relevante si se registra el issuer de Auth.js
  como `identity.external` en el panel de Cavos. Por defecto el vault Cavos
  sigue independiente.
- **Admin ops:** `user` relajado a string; si la herramienta admin existiera con
  expectativas de UUID, requeriría ajuste UI (fuera de alcance).
- **No se tocó** `contracts/`, script de symlink, ni migración Neon (otras ramas).
