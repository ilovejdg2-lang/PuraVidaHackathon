#!/usr/bin/env bash
# Symlink pnpm/npm build artifacts for a worktree (or current checkout).
#
# Shares heavy dirs across worktrees via XDG cache so each tree does not
# reinstall: node_modules (root), docs-site/node_modules, apps/web/.next.
#
# Usage:
#   bash .agents/scripts/worktree-symlink-pnpm-build.sh [worktree-path]
#   make symlink-build
#
# Never discards stderr; logs under $HOME/.local/share/humanitarian-platform/logs/
set -euo pipefail

SCRIPT="${BASH_SOURCE[0]}"
ROOT_REPO="$(cd "$(dirname "$SCRIPT")/../.." && pwd)"
WT="${1:-$ROOT_REPO}"
WT="$(cd "$WT" && pwd)"

LOG_DIR="${HOME}/.local/share/humanitarian-platform/logs"
mkdir -p "$LOG_DIR"
LOG="$LOG_DIR/worktree-symlink-pnpm-build.log"

{
  echo "== worktree-symlink-pnpm-build =="
  echo "WT=$WT"
} >"$LOG"

CACHE_BASE="${XDG_CACHE_HOME:-$HOME/.cache}/humanitarian-platform"
REPO_HASH="$(printf '%s' "$ROOT_REPO" | cksum | awk '{print $1}')"
CACHE_ROOT="$CACHE_BASE/pnpm-build-$REPO_HASH"
mkdir -p "$CACHE_ROOT"

link_artifact() {
  local rel="$1"
  local cache_dir="$CACHE_ROOT/$rel"
  local target="$WT/$rel"
  local parent
  parent="$(dirname "$target")"
  mkdir -p "$cache_dir" "$parent"

  if [ -d "$target" ] && [ ! -L "$target" ]; then
    if [ -z "$(ls -A "$cache_dir")" ]; then
      cp -a "$target"/. "$cache_dir"/ >>"$LOG" 2>&1 || true
    fi
    rm -rf "$target"
    ln -sfn "$cache_dir" "$target"
    echo "linked $rel -> cache (moved existing)" | tee -a "$LOG"
  elif [ -L "$target" ]; then
    echo "idempotent $rel (already symlink)" | tee -a "$LOG"
  elif [ ! -e "$target" ]; then
    ln -sfn "$cache_dir" "$target"
    echo "linked $rel -> cache" | tee -a "$LOG"
  else
    echo "skip $rel (exists, not a dir)" | tee -a "$LOG"
  fi
}

# pnpm workspace root + Next/API build caches.
# NOT docs-site/node_modules: Holocron runs under Podman with
# -v "$WT:/work" — a symlink into XDG cache is outside that mount and breaks SSR.
link_artifact "node_modules"
link_artifact "apps/web/.next"
link_artifact "apps/api/dist"

echo "OK: pnpm build artifact symlinks → $CACHE_ROOT" | tee -a "$LOG"
echo "log: $LOG"
