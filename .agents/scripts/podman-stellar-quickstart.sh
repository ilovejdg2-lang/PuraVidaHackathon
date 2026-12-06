#!/usr/bin/env bash
# Raise / stop Stellar Quickstart (local standalone) via Podman rootless — dogfood.
#
# Usage:
#   bash .agents/scripts/podman-stellar-quickstart.sh up
#   bash .agents/scripts/podman-stellar-quickstart.sh down
#   bash .agents/scripts/podman-stellar-quickstart.sh status
#
# Refs:
#   https://github.com/stellar/quickstart
#   https://developers.stellar.org/docs/tools/quickstart/network-modes
#   https://dev.to/riojos/setup-your-own-standalonelocal-stellar-blockchain-to-test-different-smart-contracts-dapps-3dhh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
LOG_DIR="$ROOT/.cache/logs"
mkdir -p "$LOG_DIR"

PODMAN="${PODMAN:-podman}"
STELLAR_NAME="${STELLAR_NAME:-puravida-stellar}"
STELLAR_IMAGE="${STELLAR_IMAGE:-docker.io/stellar/quickstart:latest}"
STELLAR_PORT="${STELLAR_PORT:-8000}"
ACTION="${1:-status}"

case "$ACTION" in
  up)
    "$PODMAN" rm -f "$STELLAR_NAME" \
      >"$LOG_DIR/stellar-quickstart-rm.out" \
      2>"$LOG_DIR/stellar-quickstart-rm.err" || true
    "$PODMAN" pull "$STELLAR_IMAGE" \
      >"$LOG_DIR/stellar-quickstart-pull.out" \
      2>"$LOG_DIR/stellar-quickstart-pull.err"
    cid="$("$PODMAN" run -d --name "$STELLAR_NAME" \
      -p "127.0.0.1:${STELLAR_PORT}:8000" \
      "$STELLAR_IMAGE" \
      --local --enable-stellar-rpc)"
    echo "$cid" | tee "$LOG_DIR/stellar-quickstart.cid"
    echo "stellar-up: waiting for Horizon…"
    ok=0
    for _ in $(seq 1 60); do
      code="$(curl -sS -o "$LOG_DIR/stellar-horizon.body" -w '%{http_code}' \
        "http://127.0.0.1:${STELLAR_PORT}/" \
        2>"$LOG_DIR/stellar-horizon.curl.err" || true)"
      if [[ "$code" == "200" ]]; then
        ok=1
        break
      fi
      sleep 3
    done
    if [[ "$ok" -ne 1 ]]; then
      echo "stellar-up: Horizon not ready (last HTTP=${code:-none})" >&2
      "$PODMAN" logs --tail 80 "$STELLAR_NAME" \
        >"$LOG_DIR/stellar-quickstart-boot.log" \
        2>"$LOG_DIR/stellar-quickstart-boot.err" || true
      exit 1
    fi
    echo "stellar-up OK → http://127.0.0.1:${STELLAR_PORT}/  RPC …/rpc"
    echo "passphrase: Standalone Network ; February 2017"
    ;;
  down)
    "$PODMAN" rm -f "$STELLAR_NAME" \
      >"$LOG_DIR/stellar-quickstart-down.out" \
      2>"$LOG_DIR/stellar-quickstart-down.err" || true
    echo "stellar-down OK"
    ;;
  status)
    "$PODMAN" ps -a --filter "name=${STELLAR_NAME}" \
      --format 'table {{.ID}}\t{{.Status}}\t{{.Ports}}' \
      | tee "$LOG_DIR/stellar-quickstart-status.out"
    curl -sS -o "$LOG_DIR/stellar-horizon.body" -w 'horizon_http=%{http_code}\n' \
      "http://127.0.0.1:${STELLAR_PORT}/" \
      2>"$LOG_DIR/stellar-horizon.curl.err" || echo "horizon_http=down"
    curl -sS -o "$LOG_DIR/stellar-rpc.body" -w 'rpc_http=%{http_code}\n' \
      -H 'Content-Type: application/json' \
      -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' \
      "http://127.0.0.1:${STELLAR_PORT}/rpc" \
      2>"$LOG_DIR/stellar-rpc.curl.err" || echo "rpc_http=down"
    ;;
  *)
    echo "Usage: $0 {up|down|status}" >&2
    exit 2
    ;;
esac
