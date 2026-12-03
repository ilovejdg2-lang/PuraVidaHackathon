# Node 24 Alpine + bash — LOCAL Podman dogfood base for apps/* and docs-site.
# Build: podman build -t localhost/puravida-node:24-alpine -f .agents/containers/node.Containerfile .
# Hub base: https://hub.docker.com/layers/library/node/24-alpine
FROM docker.io/library/node:24-alpine

# Alpine ash lacks bash/pipefail; install bash for Makefile + agent scripts.
RUN apk update && apk add --no-cache bash

RUN corepack enable && corepack prepare pnpm@11.1.2 --activate

WORKDIR /work
