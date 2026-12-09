#!/usr/bin/env bash
# Run Node/pnpm inside Podman rootless (dogfood LOCAL for apps/* + packages/*).
#
# Expects NODE_IMAGE with bash (localhost/puravida-node:24-alpine from
# .agents/containers/node.Containerfile). Build via: make image-node
#
# Usage:
#   bash .agents/scripts/podman-node.sh pnpm install --frozen-lockfile
#   bash .agents/scripts/podman-node.sh --detach puravida-web --publish 3000:3000 \
#        pnpm --filter @humanitarian-platform/web exec next dev --hostname 0.0.0.0 --port 3000
#
# Logs: $HOME/.seacrets/logs/podman-node-*.{out,err}
set -euo pipefail

SCRIPT="${BASH_SOURCE[0]}"
ROOT="$(cd "$(dirname "$SCRIPT")/../.." && pwd)"
LOG_DIR="${HOME}/.seacrets/logs"
mkdir -p "$LOG_DIR"

NODE_IMAGE="${NODE_IMAGE:-localhost/puravida-node:24-alpine}"
PODMAN="${PODMAN:-podman}"
PNPM_VER="${PNPM_VER:-11.1.2}"
DETACH_NAME=""
PUBLISH=""
WORKDIR="/work"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --detach) DETACH_NAME="${2:?}"; shift 2 ;;
    --publish) PUBLISH="${2:?}"; shift 2 ;;
    --workdir) WORKDIR="${2:?}"; shift 2 ;;
    -h|--help)
      sed -n '2,14p' "$SCRIPT"
      exit 0
      ;;
    *) break ;;
  esac
done

if [[ $# -eq 0 ]]; then
  echo "podman-node: missing command" >&2
  exit 2
fi

extra_mounts=()
for rel in node_modules apps/web/.next apps/api/dist; do
  path="$ROOT/$rel"
  if [[ -L "$path" ]]; then
    target="$(readlink -f "$path")"
    extra_mounts+=(-v "$target:$target:Z")
  fi
done

quoted="$(printf '%q ' "$@")"
inner="set -euo pipefail; corepack enable; corepack prepare pnpm@${PNPM_VER} --activate; ${quoted}"

if [[ -n "$DETACH_NAME" ]]; then
  "$PODMAN" rm -f "$DETACH_NAME" \
    >"$LOG_DIR/podman-node-rm-${DETACH_NAME}.out" \
    2>"$LOG_DIR/podman-node-rm-${DETACH_NAME}.err" || true
  run_args=(run -d --name "$DETACH_NAME" -e CI=true -e HOME=/tmp
    -e PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
    -v "$ROOT:/work:Z" "${extra_mounts[@]}" -w "$WORKDIR")
  [[ -n "$PUBLISH" ]] && run_args+=(-p "127.0.0.1:${PUBLISH}")
  cid="$("$PODMAN" "${run_args[@]}" "$NODE_IMAGE" bash -lc "$inner")"
  echo "$cid" | tee "$LOG_DIR/podman-node-${DETACH_NAME}.cid"
  exit 0
fi

stamp="$(date +%Y%m%dT%H%M%S)-$$"
out="$LOG_DIR/podman-node-${stamp}.out"
err="$LOG_DIR/podman-node-${stamp}.err"
"$PODMAN" run --rm -e CI=true -e HOME=/tmp \
  -e PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false \
  -v "$ROOT:/work:Z" "${extra_mounts[@]}" -w "$WORKDIR" \
  "$NODE_IMAGE" bash -lc "$inner" >"$out" 2>"$err"
ec=$?
cat "$out"
if [[ -s "$err" ]]; then cat "$err" >&2; fi
echo "podman-node log: $out / $err"
exit "$ec"
