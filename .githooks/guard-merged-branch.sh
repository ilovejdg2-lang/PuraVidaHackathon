#!/usr/bin/env bash
# guard-merged-branch.sh
#
# Central guard used by the pre-commit / pre-push hooks.
#
# Aborts when:
#   0. the operation runs in the **main working tree** (all feature work must
#      happen in a dedicated linked worktree), or
#   1. the current branch is a protected long-lived branch (`main` / `dev`), or
#   2. the branch is already merged into `origin/dev`.
#
# This enforces the GitFlow-lite + trunk-based rules in AGENTS.md:
# keep the main working tree clean on `dev`, and never commit/push directly to
# `main`/`dev` or keep working on a branch whose work already landed in `dev`.

set -u

# Scratch log sink (stderr from git plumbing is kept, never discarded).
GUARD_LOG_DIR="${TMPDIR:-/tmp}/opencode/git-workflow-enforcement"
mkdir -p "${GUARD_LOG_DIR}"

# Silent unless interactive (hooks run in the background of a commit/push).
if [[ -t 2 ]]; then
  echo "guard-merged-branch: checking branch state…" >&2
fi

# Remote to compare against. Defaults to `origin`; override with
# GIT_REMOTE or the third argument, e.g. `guard-merged-branch.sh pre-push upstream`.
REMOTE="${GIT_REMOTE:-${3:-origin}}"
PROTECTED="main dev"

# Rule 0: never commit/push from the main working tree.
# Feature work must live in a dedicated linked worktree (.agents/worktrees/<slug>),
# so the main checkout can stay clean on `dev`.
MAIN_GIT_DIR="$(git rev-parse --path-format=absolute --git-common-dir)"
CUR_GIT_DIR="$(git rev-parse --path-format=absolute --git-dir)"
if [[ "${MAIN_GIT_DIR}" == "${CUR_GIT_DIR}" ]]; then
  echo "error: refusing to run in the main working tree. Create a dedicated worktree for this branch:" >&2
  echo "  git worktree add .agents/worktrees/<slug> -b <branch> origin/dev" >&2
  exit 1
fi

# Rule 0b (BGI/WTD, obligatorio): los worktrees vinculados deben compartir
# node_modules vía symlink a la caché XDG. Sin él, los builds dentro del worktree
# fallan (p.ej. `Cannot find module '@humanitarian-platform/shared'`). Se bloquea
# commit/push hasta que corras `make symlink-build`.
WT_ROOT="$(git rev-parse --show-toplevel)"
# Se bloquea solo si node_modules EXISTE y NO es symlink. Si está ausente (repos
# frescos / aún sin instalar) no se bloquea: el incumplimiento real es tener un
# node_modules real sin compartir, no la ausencia previa a la instalación.
if [[ -e "${WT_ROOT}/node_modules" && ! -L "${WT_ROOT}/node_modules" ]]; then
  echo "error: este worktree tiene node_modules sin symlink a la caché. Corré 'make symlink-build' antes de commitear/pushear (BGI/WTD)." >&2
  exit 1
fi

# The branch currently checked out. For pre-push, fall back to the branch
# being pushed when it differs from HEAD.
BRANCH="$(git symbolic-ref --short -q HEAD || true)"
if [[ -z "${BRANCH}" && "$1" == "pre-push" ]]; then
  # pre-push args: <remote> <url> <local ref> <local sha> <remote ref> <remote sha>
  LOCAL_REF="${4:-}"
  case "${LOCAL_REF}" in
    refs/heads/*) BRANCH="${LOCAL_REF#refs/heads/}" ;;
  esac
fi

[[ -z "${BRANCH}" ]] && exit 0

# Rule 1: never work directly on a protected branch.
for protected in ${PROTECTED}; do
  if [[ "${BRANCH}" == "${protected}" ]]; then
    echo "error: refusing to run on protected branch '${BRANCH}'. Create a feature branch from dev and open a draft PR." >&2
    exit 1
  fi
done

# Rule 2: refuse to work on a branch whose content is already merged into
# origin/dev AND that carries no uncommitted work. "Already merged" is judged by
# **patch-equivalence**, not by commit ancestry: `git cherry origin/dev <branch>`
# prints `+` for commits whose patch has no equivalent in origin/dev. If there is
# no `+`, the branch's content already landed in dev (squash/rebase rewrite
# hashes, so ancestry alone is a false-positive trap).
#
# A branch freshly created from origin/dev shares the same commit, so it has no
# `+` yet; we still must not block it while it has pending work (staged/modified)
# — that is a new feature in progress. We only block when the branch has no
# unique (`+`) commits AND its working tree is clean.
if git rev-parse --verify -q "${REMOTE}/dev" > "${GUARD_LOG_DIR}/revparse.log" 2>&1; then
  if ! git cherry -v "${REMOTE}/dev" "refs/heads/${BRANCH}" | grep -q '^+'; then
    if ! git status --porcelain | grep -q .; then
      echo "error: branch '${BRANCH}' content is already merged into ${REMOTE}/dev (patch-equivalence) and has no pending work. Create a fresh feature branch from dev instead." >&2
      exit 1
    fi
  fi
fi

exit 0
