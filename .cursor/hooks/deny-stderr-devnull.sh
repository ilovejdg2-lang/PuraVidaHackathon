#!/usr/bin/env bash
# Bridge: resolve relative to this file so Cursor hooks work from any cwd.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec bash "$SCRIPT_DIR/../../.agents/hooks/deny-stderr-devnull.sh"
