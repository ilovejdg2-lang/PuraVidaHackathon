#!/usr/bin/env bash
# Deny silencing stdout/stderr to /dev/null or bare fold without a log sink.
# SSOT: .agents/hooks/deny-stderr-devnull.sh — load via symlink under .cursor/hooks/
# failClosed: true — crash/timeout => block.
set -euo pipefail

SCRIPT="${BASH_SOURCE[0]}"
if [[ -L "$SCRIPT" ]]; then
  SCRIPT="$(readlink -f "$SCRIPT")"
fi
ROOT="$(cd "$(dirname "$SCRIPT")/../.." && pwd)"
DETECT="$ROOT/.agents/hooks/stderr/detect.py"

input="$(cat)"

python3 - "$DETECT" "$input" <<'PY'
import json, sys
from pathlib import Path

detect_path = Path(sys.argv[1])
raw = sys.argv[2]
sys.path.insert(0, str(detect_path.parent))
from detect import deny_reason  # noqa: E402

try:
    data = json.loads(raw)
except json.JSONDecodeError:
    print(json.dumps({"permission": "allow"}))
    raise SystemExit(0)

command = data.get("command") or ""
reason = deny_reason(command)
if reason:
    msg = f"Blocked: {reason}"
    print(json.dumps({
        "permission": "deny",
        "user_message": msg,
        "agent_message": msg,
    }))
    raise SystemExit(0)

print(json.dumps({"permission": "allow"}))
PY
