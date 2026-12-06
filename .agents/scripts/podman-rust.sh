#!/usr/bin/env bash
# Run Rust / Stellar CLI inside Podman rootless (dogfood LOCAL for contracts/*).
#
# Usage:
#   bash .agents/scripts/podman-rust.sh cargo check --workspace --all-targets
#   bash .agents/scripts/podman-rust.sh stellar contract build
#
# Stellar CLI is installed once into XDG cache and bind-mounted at /opt/stellar-cli.
# Logs: $HOME/.local/share/humanitarian-platform/logs/podman-rust-*.{out,err}
set -euo pipefail

SCRIPT="${BASH_SOURCE[0]}"
ROOT="$(cd "$(dirname "$SCRIPT")/../.." && pwd)"
LOG_DIR="${HOME}/.local/share/humanitarian-platform/logs"
mkdir -p "$LOG_DIR"

RUST_IMAGE="${RUST_IMAGE:-docker.io/library/rust:1.85-bookworm}"
PODMAN="${PODMAN:-podman}"
STELLAR_VER="${STELLAR_VER:-30.0.1}"
CACHE_BASE="${XDG_CACHE_HOME:-$HOME/.cache}/humanitarian-platform"
STELLAR_PREFIX_HOST="$CACHE_BASE/stellar-cli-${STELLAR_VER}"
CARGO_HOME_HOST="$CACHE_BASE/cargo-home"
mkdir -p "$STELLAR_PREFIX_HOST/bin" "$CARGO_HOME_HOST"

if [[ $# -eq 0 ]]; then
  echo "podman-rust: missing command" >&2
  exit 2
fi

quoted="$(printf '%q ' "$@")"
inner=$(cat <<EOF
set -euo pipefail
export PATH=/usr/local/cargo/bin:/opt/stellar-cli/bin:\$PATH
export CARGO_HOME=/cargo-home
rustup target add wasm32v1-none >\$CARGO_HOME/rustup-target.out 2>\$CARGO_HOME/rustup-target.err || true
if [ ! -x /opt/stellar-cli/bin/stellar ]; then
  echo "installing stellar-cli ${STELLAR_VER} into cache…"
  # stellar-cli 30 needs keyring/libdbus + hidapi (libudev/libusb).
  apt-get update -qq && apt-get install -y --no-install-recommends \
    libdbus-1-dev libudev-dev libusb-1.0-0-dev pkg-config
  cargo install --locked stellar-cli --version ${STELLAR_VER} --root /opt/stellar-cli
fi
stellar version >\$CARGO_HOME/stellar-ver.out 2>\$CARGO_HOME/stellar-ver.err || true
head -n 5 \$CARGO_HOME/stellar-ver.out || true
${quoted}
EOF
)

stamp="$(date +%Y%m%dT%H%M%S)-$$"
out="$LOG_DIR/podman-rust-${stamp}.out"
err="$LOG_DIR/podman-rust-${stamp}.err"

"$PODMAN" run --rm \
  -e CARGO_HOME=/cargo-home \
  -v "$ROOT:/work:Z" \
  -v "$CARGO_HOME_HOST:/cargo-home:Z" \
  -v "$STELLAR_PREFIX_HOST:/opt/stellar-cli:Z" \
  -w /work \
  "$RUST_IMAGE" bash -lc "$inner" >"$out" 2>"$err"
ec=$?
cat "$out"
if [[ -s "$err" ]]; then cat "$err" >&2; fi
echo "podman-rust log: $out / $err"
exit "$ec"
