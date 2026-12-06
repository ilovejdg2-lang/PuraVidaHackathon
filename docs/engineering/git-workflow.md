# Git workflow — GitFlow-lite + trunk-based

## Modelo

- Dos ramas longevas: `main` (release/stable) y `dev` (trunk de integración).
- Todo el trabajo llega a `dev` **exclusivamente vía PRs**; nunca commitear directo a `dev`/`main`.

## Flujo por defecto (obligatorio)

1. Crear una rama desde **`dev`** (feature/hotfix).
2. **Abrir de inmediato un draft PR en blanco** con base `dev`.
3. Commitear los cambios en esa rama → el draft PR se actualiza y los **CI checks
   corren desde el inicio** en cada push.
4. Cuando esté listo: marcar ready-to-review, revisar, y mergear a `dev` (rebase).

## Reglas

- Nunca commitear directo a `dev` ni `main`; siempre vía PR.
- 1 cambio = 1 rama = 1 worktree = 1 PR (parity).
- El primer commit de cualquier trabajo va a un **draft PR**; los commits intermedios
  se empujan a ese PR (auditables).
- Worktrees en `.agents/worktrees/*` (uno por feature branch), gitignored en `main`.
- `/sweep-unstaged` trata `main`/`dev` como ramas base (exentas de cobertura de PR).
