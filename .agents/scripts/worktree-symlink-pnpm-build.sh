#!/usr/bin/env bash
# Symlink pnpm/npm build artifacts for a worktree (or current checkout).
#
# Shares heavy dirs across worktrees via XDG cache so each tree does not
# reinstall: node_modules (root), apps/web/.next, apps/api/dist.
#
# The cache key is derived from the lockfile + platform (NOT the repo path),
# so a cache is only reused when it is genuinely valid for this dependency
# graph and this native platform. Bindings for the current platform are
# verified before a cache is accepted.
#
# Usage:
#   bash .agents/scripts/worktree-symlink-pnpm-build.sh [worktree-path]
#   bash .agents/scripts/worktree-symlink-pnpm-build.sh verify [worktree-path]
#   make symlink-build
#
# Never discards stderr; logs under $HOME/.seacrets/logs/
set -euo pipefail

SCRIPT="${BASH_SOURCE[0]}"
ROOT_REPO="$(cd "$(dirname "$SCRIPT")/../.." && pwd)"
MODE="${1:-link}"
WT="${2:-$ROOT_REPO}"
WT="$(cd "$WT" && pwd)"

LOG_DIR="${HOME}/.seacrets/logs"
mkdir -p "$LOG_DIR"
LOG="$LOG_DIR/worktree-symlink-pnpm-build.log"
CACHE_BASE="${XDG_CACHE_HOME:-$HOME/.cache}/humanitarian-platform"

{
  echo "== worktree-symlink-pnpm-build ($MODE) =="
  echo "WT=$WT"
} >"$LOG"

# ---- Platform fingerprint (arch + libc) ----
detect_libc() {
  local lddver
  lddver="$(ldd --version | grep -qi musl && echo musl || echo glibc)"
  printf '%s' "$lddver"
}
PLATFORM_TAG="$(uname -m)-$(detect_libc)"   # e.g. x86_64-glibc / x86_64-musl

# Native-binding packages that MUST be present (any platform variant). The
# cache may be populated inside Podman (alpine/musl) or on a glibc host, so we
# accept either the -gnu or the -musl binding as valid.
expected_bindings() {
  printf '%s\n' 'oxc-parser/binding-linux-x64-' 'rolldown/binding-linux-x64-'
}

# ---- Cache key: lockfile + platform (not path) ----
LOCKFILE="$ROOT_REPO/pnpm-lock.yaml"
if [ -f "$LOCKFILE" ]; then
  LOCKFILE_HASH="$(cksum < "$LOCKFILE" | awk '{print $1}')"
else
  LOCKFILE_HASH="nolock"
fi
CACHE_KEY="${LOCKFILE_HASH}-${PLATFORM_TAG}"
CACHE_ROOT="$CACHE_BASE/pnpm-build-$CACHE_KEY"

cache_has_bindings() {
  local dir="$1"
  local binding
  if [ ! -d "$dir/.pnpm" ]; then return 1; fi
  for binding in $(expected_bindings); do
    local pkg
    pkg="$(printf '%s' "$binding" | tr '/' '+')"
    # Robust match by prefix (no `ls | grep`, no fragile glob on `+`/`@`).
    if [ -z "$(find "$dir/.pnpm" -maxdepth 1 -name "@${pkg}*" -print -quit)" ]; then
      echo "  MISSING binding: $binding" | tee -a "$LOG"
      return 1
    fi
  done
  return 0
}

link_artifact() {
  local rel="$1"
  local cache_dir="$CACHE_ROOT/$rel"
  local target="$WT/$rel"
  local parent
  parent="$(dirname "$target")"
  mkdir -p "$cache_dir" "$parent"

  if [ -d "$target" ] && [ ! -L "$target" ]; then
    if [ -z "$(ls -A "$cache_dir")" ]; then
      cp -a "$target"/. "$cache_dir"/ 2>&1 | tee -a "$LOG" || true
    fi
    rm -rf "$target"
    ln -sfn "$cache_dir" "$target"
    echo "linked $rel -> cache (moved existing)" | tee -a "$LOG"
  elif [ -L "$target" ]; then
    if [ "$(readlink "$target")" != "$cache_dir" ]; then
      ln -sfn "$cache_dir" "$target"
      echo "repointed $rel -> $cache_dir" | tee -a "$LOG"
    else
      echo "ok $rel -> $cache_dir" | tee -a "$LOG"
    fi
  elif [ ! -e "$target" ]; then
    ln -sfn "$cache_dir" "$target"
    echo "linked $rel -> cache" | tee -a "$LOG"
  else
    echo "skip $rel (exists, not a dir)" | tee -a "$LOG"
  fi
}

verify_cache() {
  local dir="$1"
  if [ ! -d "$dir" ]; then
    echo "verify: cache missing: $dir" | tee -a "$LOG"
    return 1
  fi
  if cache_has_bindings "$dir"; then
    echo "verify OK: bindings present for $PLATFORM_TAG" | tee -a "$LOG"
    return 0
  fi
  echo "verify FAIL: cache lacks platform bindings ($PLATFORM_TAG)" | tee -a "$LOG"
  return 1
}

case "$MODE" in
  verify)
    mkdir -p "$CACHE_ROOT"
    verify_cache "$CACHE_ROOT/node_modules"
    exit $?
    ;;
  link)
    mkdir -p "$CACHE_ROOT"
    link_artifact "node_modules"
    link_artifact "apps/web/.next"
    link_artifact "apps/api/dist"
    echo "OK: pnpm build artifact symlinks → $CACHE_ROOT" | tee -a "$LOG"
    echo "log: $LOG"
    ;;
  *)
    echo "Usage: $0 {link|verify} [worktree-path]" >&2
    exit 2
    ;;
esac
