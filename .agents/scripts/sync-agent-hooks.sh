#!/usr/bin/env bash
# Sync Cursor + Claude Code hook load paths to SSOT under .agents/hooks/.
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
Usage: bash .agents/scripts/sync-agent-hooks.sh [--copy] [--check]

  Symlink SSOT hooks:
    .cursor/hooks/deny-stderr-devnull.sh  <- .agents/hooks/deny-stderr-devnull.sh
    .claude/hooks/guard-shell.sh          <- .agents/hooks/guard-shell.sh
    scripts/hooks/stderr/detect.py        <- .agents/hooks/stderr/detect.py  (compat)
EOF
      exit 0
      ;;
    *) echo "unknown arg: $arg" >&2; exit 2 ;;
  esac
done

mkdir -p .cursor/hooks .claude/hooks scripts/hooks/stderr

link_one() {
  local rel_ssot="$1"
  local dest="$2"
  local ssot="$ROOT/$rel_ssot"
  if [ ! -f "$ssot" ]; then
    echo "missing SSOT: $rel_ssot" >&2
    exit 1
  fi
  if [ "$CHECK" -eq 1 ]; then
    if [ -L "$dest" ]; then
      [ -e "$dest" ] || { echo "drift: $dest broken"; return 1; }
    elif [ -f "$dest" ]; then
      cmp -s "$ssot" "$dest" || { echo "drift: $dest differs"; return 1; }
    else
      echo "drift: $dest missing"; return 1
    fi
    return 0
  fi
  rm -f "$dest"
  if [ "$MODE" = "copy" ]; then
    cp -f "$ssot" "$dest"
    chmod +x "$dest" || true
    echo "copied  $dest"
  else
    # relative from dest dir to ssot
    local dest_dir
    dest_dir="$(dirname "$dest")"
    local rel
    rel="$(python3 -c 'import os,sys; print(os.path.relpath(sys.argv[1], sys.argv[2]))' "$ssot" "$ROOT/$dest_dir")"
    ln -sfn "$rel" "$dest"
    chmod +x "$ssot" || true
    echo "linked  $dest <- $rel"
  fi
}

drift=0
link_one ".agents/hooks/deny-stderr-devnull.sh" ".cursor/hooks/deny-stderr-devnull.sh" || drift=1
link_one ".agents/hooks/guard-shell.sh" ".claude/hooks/guard-shell.sh" || drift=1
link_one ".agents/hooks/stderr/detect.py" "scripts/hooks/stderr/detect.py" || drift=1

if [ "$CHECK" -eq 1 ]; then
  [ "$drift" -eq 0 ] || { echo "sync-agent-hooks --check: DRIFT"; exit 1; }
  echo "sync-agent-hooks --check: OK"
  exit 0
fi
echo "OK ($MODE): agent hooks synced from .agents/hooks/"
