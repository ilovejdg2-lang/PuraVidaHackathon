#!/usr/bin/env bash
# Sync Cursor + Claude Code rule load paths to SSOT under .agents/rules/.
# Default: relative symlinks. Optional: --copy | --check
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

MODE=symlink
CHECK=0
for arg in "$@"; do
  case "$arg" in
    --copy) MODE=copy ;;
    --check) CHECK=1 ;;
    -h|--help)
      cat <<'EOF'
Usage: bash .agents/scripts/sync-agent-rules.sh [--copy] [--check]

  (default) Symlink each .agents/rules/<rule>.md to:
    .cursor/rules/<rule>.mdc
    .claude/rules/<rule>.md
  --copy   Materialize regular files instead of symlinks
  --check  Drift gate (exit 1 if missing/broken/differing)
EOF
      exit 0
      ;;
    *) echo "unknown arg: $arg" >&2; exit 2 ;;
  esac
done

mkdir -p .cursor/rules .claude/rules
shopt -s nullglob
rules=(.agents/rules/*.md)
if [ "${#rules[@]}" -eq 0 ]; then
  echo "sync-agent-rules: no .agents/rules/*.md — nothing to sync"
  exit 0
fi

drift=0
for ssot in "${rules[@]}"; do
  base="$(basename "$ssot" .md)"
  dest_cursor=".cursor/rules/${base}.mdc"
  dest_claude=".claude/rules/${base}.md"

  if [ "$CHECK" -eq 1 ]; then
    for dest in "$dest_cursor" "$dest_claude"; do
      if [ -L "$dest" ]; then
        [ -e "$dest" ] || { echo "drift: $dest broken symlink"; drift=1; }
      elif [ -f "$dest" ]; then
        cmp -s "$ssot" "$dest" || { echo "drift: $dest differs from SSOT"; drift=1; }
      else
        echo "drift: $dest missing"; drift=1
      fi
    done
    continue
  fi

  rm -f "$dest_cursor" "$dest_claude"
  if [ "$MODE" = "copy" ]; then
    cp -f "$ssot" "$dest_cursor"
    cp -f "$ssot" "$dest_claude"
    echo "copied  $dest_cursor + $dest_claude"
  else
    ln -sfn "../../.agents/rules/${base}.md" "$dest_cursor"
    ln -sfn "../../.agents/rules/${base}.md" "$dest_claude"
    echo "linked  $dest_cursor + $dest_claude <- .agents/rules/${base}.md"
  fi
done

if [ "$CHECK" -eq 1 ]; then
  [ "$drift" -eq 0 ] || { echo "sync-agent-rules --check: DRIFT"; exit 1; }
  echo "sync-agent-rules --check: OK"
  exit 0
fi
echo "OK ($MODE): agent rules synced from .agents/rules/"
