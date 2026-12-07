# AGENTS.md — Humanitarian Platform (PuraVida / Stellar 2026)

Shared instructions for Cursor, Claude Code, OpenCode, and other coding agents.
Human contributors start with [`README.md`](README.md).

## Project map

| Path | Role |
| --- | --- |
| `apps/web` | Next.js App Router (UI) |
| `apps/api` | NestJS API |
| `packages/shared` | Shared TypeScript types (web ↔ api) |
| `packages/stellar` | Stellar SDK infrastructure only — **not** imported by apps yet |
| `packages/config` | Shared TS / ESLint config |
| `contracts/*` | Rust / `soroban-sdk` Cargo workspace (pnpm-independent) |

Architecture invariants (do not break):

- Apps may depend on `@humanitarian-platform/shared`.
- Apps must **not** depend on `@humanitarian-platform/stellar` until an explicit
  infrastructure adapter is designed.
- Nest use-cases must not import `@stellar/stellar-sdk` directly — keep chain
  I/O in `packages/stellar` (or a future `packages/sdp-client`).
- Contracts stay outside the pnpm graph; build with Stellar CLI.

## Git hooks (mandatory)

The repo ships **versioned git hooks** under `.githooks/` (tracked, so they
arrive with every clone). They enforce the GitFlow-lite + trunk-based rules of
this repo (never commit/push directly to `main`/`dev`; never keep working on a
branch already merged into `dev`). **Activation is mandatory and part of the
standard repo flow** — not optional. Activate once per clone:

```bash
git config core.hooksPath .githooks
```

What the hooks do:

- `pre-commit` / `pre-push` abort if the current branch is `main`/`dev`, or if
  it is already merged into `origin/dev` (see `.githooks/guard-merged-branch.sh`).
- `post-merge` / `post-checkout` remind you to delete merged feature branches.

## Branching model (GitFlow-lite + trunk-based)

The repo uses a **trunk-based model with GitFlow nuances**: two long-lived branches,
`main` (release/stable) and `dev` (integration trunk). All work reaches `dev`
**exclusively via PRs**.

### Default flow (mandatory)

1. Create a branch from **`dev`** (feature/hotfix).
2. **Immediately** open a **blank draft PR** with base `dev`.
3. Commit changes to that branch — the draft PR updates and **CI checks run from
   the start** on every push.
4. When ready: mark ready-to-review, review, and merge into `dev`.

| Branch | Role | Merge type |
| --- | --- | --- |
| `main` | Release/stable — only receives integration PRs from `dev` | merge commit |
| `dev` | Integration trunk — all feature PRs target this branch | merge commit |

Rules:

- Feature branches branch from `dev` and **open a draft PR immediately** against `dev` (merged with a merge commit, `--merge`).
- Never commit directly to `dev` or `main`; always via PR.
- `dev` integrates work; `main` is updated from `dev` via a **merge commit** (never squash).
- **Never merge a pull request with `--rebase` or `--squash`** — use `--merge` (merge commit) for both `dev` and `main`. A rebase is allowed only locally (or `git pull --rebase`) to update a feature branch onto `origin/dev` before opening/updating the PR.
- **Integrating `dev` into `main` requires explicit human-in-the-loop approval.** Never run the `dev → main` integration unprompted, and never leave it pending as an open task without the reviewer's explicit authorization.
- Worktrees live under `.agents/worktrees/*` (one per feature branch); `.agents/worktrees/` is gitignored in `main`.
- **The main working tree stays on `dev` and clean**: it holds no uncommitted changes. All new work happens in a dedicated worktree at `.agents/worktrees/<slug>` (1 issue = 1 feature branch = 1 PR), branched fresh from `origin/dev`.
- `/sweep-unstaged` treats `main`/`dev` as base branches (PR-coverage exempt).
- **Always branch from fresh `dev`**: run `git fetch origin dev` first and branch from `origin/dev`, so work never starts from a stale base.
- **Never work on a merged or stale branch**: if the current branch was already merged into `dev`, create a new feature branch from `dev` before doing more work. "Already merged" is judged by **patch-equivalence** (`git cherry origin/dev <branch>` shows no `+`), not by commit ancestry, because squash/rebase merges rewrite hashes.
- **Delete branches after merge**: once a feature branch is merged, delete it both locally and remotely — except `main`/`dev`.

Git hooks (`.githooks/`) enforce the hard rules above. Activate them once per clone:

```bash
git config core.hooksPath .githooks
```

- `pre-commit` / `pre-push` abort if:
  - the current branch is `main`/`dev` (never commit directly to trunk);
  - the branch is already merged into `origin/dev` (never rework a landed change); or
  - the operation runs in the **main working tree** (all feature work must happen in a dedicated worktree).
- `post-merge` / `post-checkout` remind you to delete merged branches.


## Design tokens SSOT (color & shape)

`design/tokens.json` (W3C format) is the **single source of truth** for color and
shape in this monorepo. The active palette is **CORA** (`color.brand.*`).

Every consumer must derive from the SSOT — never hardcode hex:

| Consumer | How (sin artefactos generados) |
| --- | --- |
| Holocron/docs | Plugin `docs-site/inject-tokens-plugin.mjs` inyecta las CSS vars desde `design/tokens.json` en build (en memoria) |
| MUI (`apps/web`) | `apps/web/src/theme/fromTokens.ts` deriva la paleta desde `design/tokens.json` |
| Site accent | `docs.json` → `colors` — debe coincidir con el SSOT resuelto |
| Token docs | `design/README.md` — regenerado por `scripts/tokens/build-readme.mjs` (via `pnpm tokens:build`) |

Rules:

- **Prohibited** to hardcode hex in components/theme/docs.
- **Prohibited** to hand-edit the color/hex values in `design/README.md`.
- To change a color/typography: update `design/tokens.json`, run `pnpm tokens:build`,
  and commit the regenerated `design/README.md` in the same PR. Ni la web ni
  Holocron dependen de artefactos `generated` commiteados.
- Scripts: `scripts/tokens/build.mjs` (build), `scripts/tokens/build-readme.mjs`
  (README), `scripts/tokens/check.mjs` (enforcement guard — runs in CI and via
  `pnpm tokens:check`, wired into `prebuild`/`predev`).


## Agent profiles and skills

| Need | Location |
| --- | --- |
| Better (verification-first) profile | `.cursor/agents/better.md` · `.claude/agents/better.md` |
| Stellar durable skills (offline) | `.agents/skills/*` → vendor `stellar-dev-skill` |
| Live Stellar docs + ecosystem | MCP **stellar-raven** (`https://raven.stellar.org/mcp`) |
| Official docs-only MCP | MCP **stellar-docs** (`https://developers.stellar.org/mcp`) |

Refresh vendor skills (gitignored clone):

```bash
mkdir -p .agents/vendor
git clone --depth 1 https://github.com/stellar/stellar-dev-skill.git .agents/vendor/stellar-dev-skill
# symlinks already under .agents/skills/{smart-contracts,dapp,data,standards,assets}
```

Prefer **Raven `search` / `execute`** for current docs, network limits, and
playbooks. Prefer **local skills** for durable Rust/TS/Soroban conventions below.

## Commands

Package manager is **pnpm** (`packageManager` in root `package.json`). Orchestration is **Turborepo**.

```bash
pnpm install --frozen-lockfile
pnpm build          # turbo: packages then apps
pnpm lint
pnpm typecheck
pnpm dev            # turbo build packages, then web+api in parallel
pnpm contracts:check
pnpm contracts:build   # requires Stellar CLI; not plain cargo build --target wasm
```

Never silence stderr to `/dev/null`. Prefer logs under `~/.seacrets/logs/` for agent probes.

## Code conventions — TypeScript (apps + packages)

Aligned with Stellar `dapp` skill + this monorepo:

1. **Node ≥ 24.9** (repo engines); Stellar JS SDK expects modern Node (22+).
2. ESM (`"type": "module"`) across packages; match existing Nest/Next layouts.
3. One shared network config module when wiring Stellar (Horizon + RPC +
   passphrase). Fail fast on missing mainnet RPC env.
4. Prefer `@stellar/stellar-sdk` only inside `packages/stellar` (or a dedicated
   client package). Use `contract.Client` for Soroban invokes; do not hand-roll
   `invokeHostFunction` unless you need resource/auth surgery.
5. Do not mix classic ops and contract ops in one transaction.
6. Wallet UX: loading while signing, show hash, poll confirmation, handle
   reject / wrong network / insufficient fee / unfunded account.
7. Shared types live in `packages/shared`; do not duplicate DTOs in web and api.
8. Tests: Vitest in API; keep BDD-readable names (Given/When/Then in the
   description). No silent catches.

## Code conventions — Rust / Stellar smart contracts

Aligned with Stellar `smart-contracts` skill (protocol/`soroban-sdk` major must
match the target network — currently this repo pins **`soroban-sdk` 29**):

1. `#![no_std]` — use `soroban_sdk` types, not `std`.
2. Target **`wasm32v1-none`**. Install once: `rustup target add wasm32v1-none`.
3. **Build WASM with `stellar contract build`**, not `cargo build --target …`
   (SDK ≥ 28 stops plain cargo wasm builds so the CLI can strip unreachable
   spec entries).
4. `crate-type = ["lib", "cdylib"]`; release profile: `opt-level = "z"`,
   `panic = "abort"`, `lto = true`, overflow checks on (see root `Cargo.toml`).
5. Prefer `__constructor` for one-shot init; typed `#[contracterror]` /
   `#[contractevent]`; extend TTLs on instance/persistent storage you care about.
6. Auth: `Address::require_auth()` on privileged paths; mock auth only in tests.
7. Unit tests with `soroban-sdk` `testutils` via `cargo test` (native).
8. Before mainnet: security checklist (auth, re-init, arithmetic, TTL, cross-contract)
   and prefer attested builds (SEP-0055 / stellar-expert workflow).

## Code conventions — Stellar platform / SEPs

1. Testnet first; pin SDK major to the network protocol you deploy to.
2. Prefer **RPC** over Horizon for contract work; Horizon for classic account ops.
3. Wallet registration / recipient onboarding for disbursements uses **SEP-10 +
   SEP-24** (SDP hosts these natively in recent versions).
4. Do not embed distribution secrets in the frontend. Hot wallets stay small;
   cold storage for reserves.
5. When integrating SDP, treat it as an **org ops platform** (disbursements,
   receivers, payments) — not a replacement for on-chain donation contracts
   unless product scope says so. See agent notes on SDP below.


## Materials module (off-chain)

Bienes (agua, kits, etc.) live in Nest + Supabase — **not** via `@stellar/stellar-sdk`
in apps. Do not fold material receive/distribute into Cavos / Trustless Work /
Soroban paths.

| Piece | Where |
| --- | --- |
| Migrations | `supabase/migrations/202612050003_material_needs.sql`, `202612050005_material_tracking.sql` |
| Nest | `apps/api/src/materials/*` |
| Shared helpers | `packages/shared` materials / QR label / geo-mail |
| Web donor | `/campanas/[id]/aportar`, `/cuenta/donativos` (Materiales), `…/aportes/[id]`, `…/etiquetas` |
| Web org | `/organizacion/campanas/[id]/materiales` |
| Docs | `docs/how-to/materials/*`, `api/materials.md` |
| OpenSpec | change `material-tracking-chat-geo`; main spec `openspec/specs/material-tracking/` |
| Dogfood notes | `.agents/evidence/material-tracking-20261205/` |

Public codes: contribution `PV-…`, package `PK-…`. Geo notify prefs:
`PATCH /v1/me/geo-prefs`; publish → `mail_outbox` sandbox only (no SMTP). No live GPS.


## Better profile (when invoked)

Use `.cursor/agents/better.md`: BDD · Jidoka · No-Workarounds · dogfood.
No fix without root-cause investigation; preserve stderr; verify against real
artifacts.

## Definition of done

- Diff stays inside the intended app/package/contract boundary.
- `pnpm build` / `pnpm typecheck` (and `pnpm contracts:check` if Rust touched) green.
- No new direct `@stellar/stellar-sdk` imports under `apps/*`.
- Docs and comments explain **why**, not a restatement of the code.

## Storybook

Storybook vive en `apps/web` (framework `@storybook/nextjs-vite`).

- **Taxonomía atomic pillar-first**: el título de cada story DEBEN ser
  `<Pillar>/<AtomicLevel>/<Component>` (p.ej. `Platform/Foundations/Colors`).
  Pillars y niveles se definen en `apps/web/.atomic-design-rules.json`.
  El enforcement corre con `pnpm storybook:check-titles` (en CI).
- **Tokens como fuente única**: las stories de Foundations leen los valores
  reales desde `brandedTheme.ts` (que deriva de `design/tokens.json` en código
  vía `src/theme/fromTokens.ts`). Prohibido hardcodear hex.
- **Interaction testing**: usar `storybook/test` (play functions con `expect`,
  `fn`, `userEvent`).
- **Comandos**:
  - `pnpm --filter @humanitarian-platform/web storybook` — dev server (puerto 6006).
  - `pnpm --filter @humanitarian-platform/web build-storybook` — build estático.
  - `pnpm --filter @humanitarian-platform/web storybook:check-titles` — taxonomy gate.
  - `pnpm --filter @humanitarian-platform/web test:storybook` — test runner (Vitest + Playwright).
  - `pnpm --filter @humanitarian-platform/web test:e2e` — Playwright e2e.
