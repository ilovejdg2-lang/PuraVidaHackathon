# Subordinate — Auth.js + GitHub (migrar de Supabase auth)

**Repo:** `/home/kvttvrsis/Documentos/GitHub/lapc506/PuraVidaHackathonStellar2026` (worktree `.agents/worktrees/authjs-github`, rama `authjs-github`).
**Rol:** implementer (opencode). **Modo:** direct.
**Objetivo:** reemplazar el auth de Supabase en `apps/web` por **Auth.js v5** con **proveedor GitHub**, y que el API (`apps/api`) verifique las sesiones de Auth.js. El dominio no cambia.

## Alcance

### Web (`apps/web`)
- Agregar `next-auth` / `@auth/nextjs` (v5) y configurar `auth.ts`/`auth.config.ts` con el provider GitHub (`AUTH_GITHUB_ID`/`AUTH_GITHUB_SECRET`, `AUTH_SECRET`).
- **Session strategy: JWT** (no database) para que el API pueda verificar el token sin DB.
- Reemplazar el uso de `@supabase/supabase-js` en `src/auth/*` (`useSessionProfile`, `ContactProfileForm`), páginas y componentes que lean sesión/token.
- Migrar el flujo de sign-in (hoy Google vía Supabase) a Auth.js con GitHub.
- Mantener el contrato de `useSessionProfile` (exporta `session`, `token`, `ready`, `refresh`, `profile`) para no romper consumidores.
- No dejar `@supabase/supabase-js` sin usar si deja de ser necesario (limpiar).

### API (`apps/api`)
- Reemplazar `apps/api/src/identity/session.ts` (`SupabaseSession`) por una verificación del JWT de Auth.js (E `AUTH_SECRET`).
- **Cáveat Auth.js JWT**: por defecto Auth.js **cifra** la sesión (JWE). Para que el API la verifique, alinear la config: usar `encode`/`decode` explícitos o una estrategia de JWT que el API pueda validar con `jose` (HS256 + `AUTH_SECRET`). Documentar la decisión.
- Ajustar inyección en los módulos que usan `SupabaseSession` (identity, custody, donations, etc.) al nuevo servicio.

### Env / docs
- Actualizar `infra/auth/.env.example` si hace falta (GitHub).
- Actualizar refs a Supabase auth en docs/README que queden obsoletas.

## Fuera de alcance
- Tele migrar la DB a Neon (otra rama). No tocar `contracts/`. No tocar el script de symlink.
- No configurar Google/GCP (queda para después).

## Archivos reclamados
- `apps/web/src/auth/*`, páginas/componentes que usan sesión, `apps/api/src/identity/session.ts` y módulos dependientes, docs/env.

## Dependencias
- Baseline: `befe72d` (dev integrado). Mantener el resto de ramas intacto.

## Evidencia esperada
- Diff; `pnpm --filter @humanitarian-platform/web typecheck` y `pnpm --filter @humanitarian-platform/api typecheck` verdes; `pnpm --filter api test` verde; build de web; lista de archivos; decisión de JWT (encode/decode) documentada; incertidumbre restante.

## Verificación
- El worker verifica typecheck/tests/build; el controller corre verificación final y revisión de diff.

## Condiciones de parada
- Ediciones fuera de alcance; romper builds/tests sin poder resolverlo; ambigüedad de diseño de sesión que requiera decisión del controller (reportar, no improvisar). Preservar cambios de otras ramas.
