# Makefile — LOCAL bootstrap via Podman rootless (dogfood).
#
# Targets split by concern; runtime is always Podman rootless:
#   make bootstrap       # web + api + contracts + Stellar Quickstart local (:8000)
#   make docs-bootstrap  # Holocron docs-site → :5173
#
# Usage: make help

SHELL := bash
.SHELLFLAGS := -eu -o pipefail -c

ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST))))
PODMAN ?= podman
PNPM_VER ?= 11.1.2
NODE_BASE ?= docker.io/library/node:24-alpine
NODE_IMAGE ?= localhost/puravida-node:24-alpine
NODE_CONTAINERFILE ?= $(ROOT)/.agents/containers/node.Containerfile
RUST_IMAGE ?= docker.io/library/rust:1.85-bookworm
HOLOCRON_NAME ?= puravida-holocron
HOLOCRON_PORT ?= 5173
WEB_NAME ?= puravida-web
WEB_PORT ?= 3000
API_NAME ?= puravida-api
API_PORT ?= 3001
STELLAR_NAME ?= puravida-stellar
STELLAR_PORT ?= 8000
STELLAR_IMAGE ?= docker.io/stellar/quickstart:latest
LOG_DIR ?= $(ROOT)/.cache/logs

PODMAN_NODE := bash "$(ROOT)/.agents/scripts/podman-node.sh"
PODMAN_RUST := bash "$(ROOT)/.agents/scripts/podman-rust.sh"
PODMAN_STELLAR := bash "$(ROOT)/.agents/scripts/podman-stellar-quickstart.sh"

.PHONY: help doctor bootstrap bootstrap-host docs-bootstrap verify \
	tokens domain presentation application infra-ts infra-onchain docs \
	install build lint typecheck lint-shell test test-integration \
	db-migrate db-seed stop \
	sync-agents symlink-build image-node \
	dev dev-web dev-api down \
	docs-up docs-down docs-logs docs-status \
	stellar-up stellar-down stellar-status \
	contracts-check contracts-build contracts-test

help:
	@echo "LOCAL Podman rootless (dogfood) — Clean Architecture"
	@echo "  make doctor              # Podman rootless + image-node + agent symlinks"
	@echo "  make image-node          # build $(NODE_IMAGE) (node:24-alpine + bash)"
	@echo "  make sync-agents         # .agents SSOT → .cursor/.claude symlinks"
	@echo "  make symlink-build       # host cache symlinks (mounted into Podman)"
	@echo "  make bootstrap           # web+api+contracts + Stellar local :$(STELLAR_PORT)"
	@echo "  make bootstrap-host      # Windows/host path (no Podman): pnpm + migrate + tests"
	@echo "  make db-migrate          # apply supabase/migrations to DATABASE_URL (Neon)"
	@echo "  make db-seed             # idempotent Testnet emergencies seed"
	@echo "  make test                # shared + api vitest"
	@echo "  make stop | down         # stop containers / note host pids"
	@echo "  make docs-bootstrap      # Holocron via Podman → :$(HOLOCRON_PORT)"
	@echo "  make verify              # build all app layers in Podman (no long-run)"
	@echo "  make down                # stop web/api/holocron/stellar containers"
	@echo "  make lint-shell          # forbid /dev/null in Makefile + scripts SSOT"
	@echo ""
	@echo "Layers (cada una corre en Podman rootless)"
	@echo "  make tokens | domain | presentation | application | infra-ts | infra-onchain"
	@echo ""
	@echo "Stellar dogfood (Quickstart standalone + unit tests)"
	@echo "  make stellar-up | stellar-status | stellar-down"
	@echo "  make contracts-test      # cargo test --workspace (Env unit tests)"
	@echo ""
	@echo "Docs (separado de bootstrap app)"
	@echo "  make docs-bootstrap | docs | docs-up | docs-down | docs-logs | docs-status"
	@echo ""
	@echo "Dev (contenedores)"
	@echo "  make dev | dev-web | dev-api | down"
	@echo "  make contracts-check | contracts-build"

# ============================ LOCAL — doctor / bootstrap ============================

sync-agents:
	@bash "$(ROOT)/.agents/scripts/sync-agent-rules.sh"
	@bash "$(ROOT)/.agents/scripts/sync-agent-hooks.sh"
	@bash "$(ROOT)/.agents/scripts/sync-agent-rules.sh" --check
	@bash "$(ROOT)/.agents/scripts/sync-agent-hooks.sh" --check
	@echo "sync-agents OK"

symlink-build:
	@bash "$(ROOT)/.agents/scripts/worktree-symlink-pnpm-build.sh" "$(ROOT)"

lint-shell:
	@bash "$(ROOT)/scripts/lint/check-no-devnull-redirects.sh" \
		"$(ROOT)/Makefile" \
		"$(ROOT)/.agents/scripts/sync-agent-rules.sh" \
		"$(ROOT)/.agents/scripts/sync-agent-hooks.sh" \
		"$(ROOT)/.agents/scripts/worktree-symlink-pnpm-build.sh" \
		"$(ROOT)/.agents/scripts/podman-node.sh" \
		"$(ROOT)/.agents/scripts/podman-rust.sh" \
		"$(ROOT)/.agents/scripts/podman-stellar-quickstart.sh" \
		"$(ROOT)/.agents/hooks/deny-stderr-devnull.sh" \
		"$(ROOT)/.agents/hooks/guard-shell.sh" \
		"$(ROOT)/scripts/lint/check-no-devnull-redirects.sh"
	@echo "lint-shell OK"

image-node:
	@mkdir -p "$(LOG_DIR)"
	@$(PODMAN) pull $(NODE_BASE)
	@$(PODMAN) build -t $(NODE_IMAGE) -f $(NODE_CONTAINERFILE) "$(ROOT)" \
		> "$(LOG_DIR)/make-image-node.out" 2> "$(LOG_DIR)/make-image-node.err"
	@$(PODMAN) run --rm $(NODE_IMAGE) bash -lc 'bash --version | head -n 1; node -v; pnpm -v' \
		| tee "$(LOG_DIR)/make-image-node-verify.out"
	@echo "image-node OK → $(NODE_IMAGE) (alpine + bash)"

doctor: sync-agents image-node
	@mkdir -p "$(LOG_DIR)"
	@echo "== doctor (Podman rootless dogfood) =="
	@command -v $(PODMAN)
	@$(PODMAN) info --format 'podman={{.Version.Version}} rootless={{.Host.Security.Rootless}}' | tee "$(LOG_DIR)/doctor-podman.out"
	@rg -q 'rootless=true' "$(LOG_DIR)/doctor-podman.out"
	@$(PODMAN) image exists $(NODE_IMAGE)
	@$(PODMAN) image exists $(RUST_IMAGE) || $(PODMAN) pull $(RUST_IMAGE)
	@test -f "$(ROOT)/tokens/tokens.json"
	@test -d "$(ROOT)/apps/web"
	@test -d "$(ROOT)/apps/api"
	@test -d "$(ROOT)/contracts"
	@test -L "$(ROOT)/.cursor/rules/no-stderr-devnull.mdc"
	@test -L "$(ROOT)/.cursor/hooks/deny-stderr-devnull.sh"
	@if command -v openspec; then openspec --version; else echo "openspec: (optional) not installed"; fi
	@echo "doctor OK — todo el LOCAL bootstrap usa Podman rootless"

install: symlink-build
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm install --frozen-lockfile

tokens:
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm tokens:build
	@test -f "$(ROOT)/tokens/generated/holocron-tokens.css"
	@test -f "$(ROOT)/apps/web/src/theme/generated/mui-palette.json"
	@echo "tokens OK (Podman)"

domain: install
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm --filter @humanitarian-platform/shared build
	@echo "domain (packages/shared) OK (Podman)"

infra-ts: install
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm --filter @humanitarian-platform/stellar build
	@echo "infra-ts (packages/stellar) OK (Podman)"

presentation: tokens domain
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm --filter @humanitarian-platform/web build
	@echo "presentation (apps/web) OK (Podman)"

application: domain
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm --filter @humanitarian-platform/api build
	@echo "application (apps/api) OK (Podman)"

infra-onchain: contracts-check contracts-build
	@echo "infra-onchain (contracts) OK (Podman)"

contracts-check:
	@RUST_IMAGE=$(RUST_IMAGE) $(PODMAN_RUST) cargo check --workspace --all-targets
	@echo "contracts-check OK (Podman)"

contracts-build:
	@RUST_IMAGE=$(RUST_IMAGE) $(PODMAN_RUST) stellar contract build
	@echo "contracts-build OK (Podman)"

contracts-test:
	@RUST_IMAGE=$(RUST_IMAGE) $(PODMAN_RUST) cargo test --workspace
	@echo "contracts-test OK (Podman) — see how-to/stellar/contract-testing.md"

stellar-up:
	@STELLAR_NAME=$(STELLAR_NAME) STELLAR_PORT=$(STELLAR_PORT) STELLAR_IMAGE=$(STELLAR_IMAGE) \
		$(PODMAN_STELLAR) up

stellar-down:
	@STELLAR_NAME=$(STELLAR_NAME) $(PODMAN_STELLAR) down

stellar-status:
	@STELLAR_NAME=$(STELLAR_NAME) STELLAR_PORT=$(STELLAR_PORT) $(PODMAN_STELLAR) status

docs:
	@mkdir -p "$(LOG_DIR)"
	@$(PODMAN) run --rm \
		-v "$(ROOT):/work:Z" \
		-w /work/docs-site \
		$(NODE_IMAGE) \
		bash -lc 'set -euo pipefail; export CI=true; corepack enable; corepack prepare pnpm@$(PNPM_VER) --activate; pnpm install --frozen-lockfile' \
		> "$(LOG_DIR)/make-docs-install.out" 2> "$(LOG_DIR)/make-docs-install.err"
	@echo "docs (docs-site pnpm install via Podman) OK — see $(LOG_DIR)/make-docs-install.out"

docs-up: tokens image-node
	@mkdir -p "$(LOG_DIR)"
	@$(PODMAN) rm -f $(HOLOCRON_NAME) >"$(LOG_DIR)/make-docs-rm.out" 2>"$(LOG_DIR)/make-docs-rm.err" || true
	@# If root node_modules is an XDG-cache symlink, bind-mount the target (Holocron writes .vite there)
	@nm_extra=""; \
	if [ -L "$(ROOT)/node_modules" ]; then \
	  nm_target=$$(readlink -f "$(ROOT)/node_modules"); \
	  mkdir -p "$$nm_target/.vite/holocron"; \
	  nm_extra="-v $$nm_target:$$nm_target:Z"; \
	else \
	  mkdir -p "$(ROOT)/node_modules/.vite/holocron"; \
	fi; \
	$(PODMAN) run -d --name $(HOLOCRON_NAME) \
		-p 127.0.0.1:$(HOLOCRON_PORT):$(HOLOCRON_PORT) \
		-v "$(ROOT):/work:Z" $$nm_extra \
		-w /work/docs-site \
		$(NODE_IMAGE) \
		bash -lc 'set -euo pipefail; export CI=true; mkdir -p /work/node_modules/.vite/holocron; corepack enable; corepack prepare pnpm@$(PNPM_VER) --activate; pnpm install --frozen-lockfile; exec pnpm exec vite --config /work/docs-site/vite.config.ts --host 0.0.0.0 --port $(HOLOCRON_PORT)' \
		> "$(LOG_DIR)/make-docs-up.out" 2> "$(LOG_DIR)/make-docs-up.err"
	@echo "Holocron Podman rootless → http://127.0.0.1:$(HOLOCRON_PORT)  (name=$(HOLOCRON_NAME))"
	@echo "logs: make docs-logs"

docs-down:
	@mkdir -p "$(LOG_DIR)"
	@$(PODMAN) rm -f $(HOLOCRON_NAME) >"$(LOG_DIR)/make-docs-down.out" 2>"$(LOG_DIR)/make-docs-down.err" || true
	@echo "docs-down OK"

docs-logs:
	@$(PODMAN) logs -f $(HOLOCRON_NAME)

docs-status:
	@$(PODMAN) ps -a --filter name=$(HOLOCRON_NAME) --format 'table {{.ID}}\t{{.Status}}\t{{.Ports}}'

build: tokens domain infra-ts
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm build
	@echo "build OK (Podman)"

lint: install
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm lint

typecheck: install tokens
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm typecheck

dev-web: tokens domain
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) \
		--detach $(WEB_NAME) --publish $(WEB_PORT):$(WEB_PORT) \
		pnpm --filter @humanitarian-platform/web exec next dev --hostname 0.0.0.0 --port $(WEB_PORT)
	@echo "web Podman → http://127.0.0.1:$(WEB_PORT)  (name=$(WEB_NAME))"

dev-api: domain
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) \
		--detach $(API_NAME) --publish $(API_PORT):$(API_PORT) \
		pnpm --filter @humanitarian-platform/api exec nest start --watch
	@echo "api Podman → http://127.0.0.1:$(API_PORT)  (name=$(API_NAME))"

dev: tokens domain infra-ts
	@$(MAKE) dev-api
	@$(MAKE) dev-web
	@echo "dev OK — web :$(WEB_PORT) api :$(API_PORT) (Podman rootless)"

down:
	@mkdir -p "$(LOG_DIR)"
	@$(PODMAN) rm -f $(WEB_NAME) $(API_NAME) $(HOLOCRON_NAME) $(STELLAR_NAME) \
		>"$(LOG_DIR)/make-down.out" 2>"$(LOG_DIR)/make-down.err" || true
	@echo "down OK"

# Layer gate (build only, no long-running servers)
verify: doctor tokens domain infra-ts presentation application infra-onchain contracts-test
	@echo "verify OK (apps/web + apps/api + contracts + unit tests) via Podman rootless"

# Host bootstrap (no Podman) — preferred on Windows / CI agents without Podman
bootstrap-host:
	@node "$(ROOT)/scripts/bootstrap/host-bootstrap.mjs"
	@echo "bootstrap-host OK — see .cache/logs/host-bootstrap.log"
	@echo "  With servers: pnpm bootstrap:start"
	@echo "  Windows without Make: pnpm bootstrap"

db-migrate:
	@node "$(ROOT)/apps/api/scripts/apply-neon-migrations.mjs"

db-seed:
	@BOOTSTRAP_SEED=1 node "$(ROOT)/apps/api/scripts/seed-testnet-emergencies.mjs"

test:
	@NODE_IMAGE=$(NODE_IMAGE) PNPM_VER=$(PNPM_VER) $(PODMAN_NODE) pnpm test

test-integration: bootstrap-host
	@echo "test-integration: host bootstrap (typecheck + vitest gates) OK"

stop: down
	@echo "stop OK (Podman containers). Host bootstrap pids: .cache/logs/host-bootstrap.pids"

# App bootstrap: layers + unit tests + Quickstart local + web/api
# Docs Holocron stays on make docs-bootstrap
# Env: copy .env.*.example first; set DATABASE_URL for migrate inside containers via --env-file (manual until wired).
bootstrap: doctor install tokens domain infra-ts presentation application infra-onchain contracts-test
	@$(MAKE) down
	@$(MAKE) stellar-up
	@$(MAKE) dev
	@echo "bootstrap LOCAL OK — Podman rootless dogfood"
	@echo "  apps/web:     http://127.0.0.1:$(WEB_PORT)  ($(WEB_NAME))"
	@echo "  apps/api:     http://127.0.0.1:$(API_PORT)  ($(API_NAME))"
	@echo "  Stellar:      http://127.0.0.1:$(STELLAR_PORT)/  RPC …/rpc  ($(STELLAR_NAME))"
	@echo "  contracts:    WASM + cargo test OK"
	@echo "  how-to:       how-to/stellar/local-network.md + unit-tests.md"
	@echo "  Holocron:     make docs-bootstrap  (target separado)"
	@echo "  Host/Windows: make bootstrap-host  or  pnpm bootstrap"

# Holocron-only (still Podman rootless) — separate from app/testnet bootstrap
docs-bootstrap: doctor tokens
	@test -f "$(ROOT)/docs.json"
	@$(MAKE) docs
	@$(MAKE) docs-up
	@echo "docs-bootstrap OK → http://127.0.0.1:$(HOLOCRON_PORT)  (make docs-status)"
