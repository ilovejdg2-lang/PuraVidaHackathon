#!/usr/bin/env bash
# Run Rust / Stellar CLI inside Podman rootless (dogfood LOCAL for contracts/*).
#
# Uses the official Stellar Foundation image (SEP-58 compatible), which already
# ships the Rust toolchain (wasm32v1-none) and the `stellar` CLI plus the
# runtime libs the CLI needs (libdbus-1-3, libssl3, libudev1):
#   docker.io/stellar/stellar-cli:v0.27.1  (pin in RUST_IMAGE)
#
# Usage:
#   bash .agents/scripts/podman-rust.sh cargo check --workspace --all-targets
#   bash .agents/scripts/podman-rust.sh cargo test --workspace
#   bash .agents/scripts/podman-rust.sh stellar contract build
#
# The repo root is bind-mounted at /source (the image's WORKDIR). We run as
# root inside the container (--user 0) so cargo can write target/ even when
# the host dir is root-owned. Logs: $HOME/.seacrets/logs/podman-rust-*.{out,err}
set -euo pipefail

SCRIPT="${BASH_SOURCE[0]}"
ROOT="$(cd "$(dirname "$SCRIPT")/../.." && pwd)"
LOG_DIR="${HOME}/.seacrets/logs"
mkdir -p "$LOG_DIR"

RUST_IMAGE="${RUST_IMAGE:-docker.io/stellar/stellar-cli:30.0.1}"
PODMAN="${PODMAN:-podman}"

if [[ $# -eq 0 ]]; then
  echo "podman-rust: missing command" >&2
  exit 2
fi

# Pick the image entrypoint by the driver command and drop the leading verb:
#   cargo check|test …  → --entrypoint cargo, drop `cargo`
#   stellar …            → default ENTRYPOINT ["stellar"], drop `stellar`
case "$1" in
  cargo)  entry=(--entrypoint cargo); shift;;
  stellar) entry=(); shift;;
  *) echo "podman-rust: unknown driver '$1' (expected cargo|stellar)" >&2; exit 2;;
esac

stamp="$(date +%Y%m%dT%H%M%S)-$$"
out="$LOG_DIR/podman-rust-${stamp}.out"
err="$LOG_DIR/podman-rust-${stamp}.err"

"$PODMAN" run --rm "${entry[@]}" --user 0 \
  -v "$ROOT:/source:Z" \
  -w /source \
  "$RUST_IMAGE" "$@" >"$out" 2>"$err"
ec=$?
cat "$out"
if [[ -s "$err" ]]; then cat "$err" >&2; fi
echo "podman-rust log: $out / $err"
exit "$ec"
