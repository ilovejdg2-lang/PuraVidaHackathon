#!/usr/bin/env bash
# Claude Code PreToolUse(Bash) — deny /dev/null silencing and bare fold without sink.
# SSOT: .agents/hooks/guard-shell.sh — load via symlink under .claude/hooks/
set -euo pipefail

SCRIPT="${BASH_SOURCE[0]}"
if [[ -L "$SCRIPT" ]]; then
  SCRIPT="$(readlink -f "$SCRIPT")"
fi
ROOT="$(cd "$(dirname "$SCRIPT")/../.." && pwd)"
CFG="$ROOT/.claude/config/stderr-hooks.json"
DETECT="$ROOT/.agents/hooks/stderr/detect.py"

if [ "${MNM_DISABLE_STDERR_HOOK:-}" = "1" ] || [ "${CLAUDE_DISABLE_PLUGIN_HOOKS:-}" = "1" ]; then
  exit 0
fi

if [ -f "$CFG" ]; then
  if python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); sys.exit(0 if d.get("preserve_stderr", True) is False else 1)' "$CFG"; then
    exit 0
  fi
fi

CMD="${CLAUDE_TOOL_INPUT_COMMAND:-${CLAUDE_BASH_COMMAND:-}}"
if [ -z "$CMD" ] && [ -n "${1:-}" ]; then
  CMD="$1"
fi
if [ -z "$CMD" ]; then
  exit 0
fi

if python3 "$DETECT" --command "$CMD"; then
  exit 0
fi
exit 2
