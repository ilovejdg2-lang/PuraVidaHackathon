# stderr / stream preserve hooks

Blocks agent shell commands and checked-in shell/`Makefile` lines that discard
streams to `/dev/null`, or fold with bare `2>&1` without a file/`tee` sink.

**SSOT** lives under `.agents/`. Cursor/Claude load paths are **symlinks** from
`make sync-agents` (`bash .agents/scripts/sync-agent-{rules,hooks}.sh`).

| Surface | Load path | SSOT |
| --- | --- | --- |
| Detector | `scripts/hooks/stderr/detect.py` (symlink) | `.agents/hooks/stderr/detect.py` |
| Cursor hook | `.cursor/hooks/deny-stderr-devnull.sh` | `.agents/hooks/deny-stderr-devnull.sh` |
| Cursor rule | `.cursor/rules/no-stderr-devnull.mdc` | `.agents/rules/no-stderr-devnull.md` |
| Claude hook | `.claude/hooks/guard-shell.sh` | `.agents/hooks/guard-shell.sh` |
| Claude rule | `.claude/rules/no-stderr-devnull.md` | same rule SSOT |
| Claude config | `.claude/config/stderr-hooks.json` | `"preserve_stderr": true` |
| Lint | `make lint-shell` | `scripts/lint/check_no_devnull_redirects.py` |

pnpm worktree build artifacts: `make symlink-build` →
`.agents/scripts/worktree-symlink-pnpm-build.sh`.

Preferred sink: `cmd >"$HOME/.local/share/humanitarian-platform/logs/name.log" 2>&1` or `cmd 2>&1 | tee …`.
