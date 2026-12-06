## ADDED Requirements

### Requirement: Guard contra trabajo en ramas protegidas

El sistema MUST abortar commits y pushes en las ramas longevas `main` y `dev`. El trabajo debe entrar a `dev` exclusivamente vía feature branches y PRs.

#### Scenario: Commit directo en `main` o `dev`

- **WHEN** un hook `pre-commit` o `pre-push` corre con la rama actual en `main` o `dev`
- **THEN** el hook SHALL abortar la operación con un error que indica crear una feature branch desde `dev`

### Requirement: Guard contra ramas ya mergeadas

El sistema MUST detectar y abortar trabajo sobre ramas feature que ya fueron mergeadas a `dev` (es decir, que son ancestro de `origin/dev`).

#### Scenario: Rama ya integrada en `dev`

- **WHEN** un hook `pre-commit` o `pre-push` corre y la rama actual es ancestro de `origin/dev`
- **THEN** el hook SHALL abortar la operación indicando crear una feature branch fresca desde `dev`

### Requirement: Recordatorio de limpieza de ramas mergeadas

El sistema MUST recordar al desarrollador eliminar ramas locales mergeadas después de integraciones (hook `post-merge` / `post-checkout`), sin bloquear la operación.

#### Scenario: Post-merge con ramas elegibles

- **WHEN** se ejecuta un `post-merge` o `post-checkout` y existen ramas locales (distintas de `main`/`dev`) totalmente mergeadas
- **THEN** el hook SHALL imprimir un recordatorio de `git branch -d <rama>` / `git push origin --delete <rama>`, sin fallar

### Requirement: Activación documentada

El sistema MUST documentar cómo activar la infraestructura de hooks en `AGENTS.md` (`git config core.hooksPath .githooks`) y el script central `guard-merged-branch.sh` invocado por los hooks.

#### Scenario: Activación en un clone nuevo

- **WHEN** un desarrollador sigue la documentación de `AGENTS.md`
- **THEN** SHALL poder activar los hooks con `git config core.hooksPath .githooks` y verificar que aplican los guards
