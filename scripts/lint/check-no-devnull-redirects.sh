#!/usr/bin/env bash
# Wrapper for scripts/lint/check_no_devnull_redirects.py
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PY="${ROOT}/scripts/lint/check_no_devnull_redirects.py"

if [ "$#" -eq 0 ]; then
  echo "check-no-devnull-redirects: no files (nothing to check)" >&2
  exit 0
fi

exec python3 "$PY" "$@"
