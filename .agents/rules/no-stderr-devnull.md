---
description: Ban hiding stdout/stderr with /dev/null or bare fold — log with files or tee
alwaysApply: true
---

# Streams must be logged — never silenced to /dev/null

**HARD BAN. Zero exceptions for silence. Folding only when writing logs.**

**SSOT:** edit only `.agents/rules/no-stderr-devnull.md`. Load paths are symlinks
recreated by `bash .agents/scripts/sync-agent-rules.sh`.

## Forbidden

1. Silencing **any** stream to `/dev/null`:
   - `2>/dev/null`, `2> /dev/null`, `2>>/dev/null`
   - `>/dev/null`, `> /dev/null`, `>>/dev/null`
   - `&>/dev/null`, `>&/dev/null` (any whitespace variant)
   - `curl … -o /dev/null` (use `-o $HOME/.local/share/humanitarian-platform/logs/<name>.body` or similar)

2. Folding stderr into stdout **without** a log sink:
   - Bare fold without writing to a file or `tee` to a file
   - Capturing a merged stream into a variable without a sink

## Required

- Send streams to a **file**: `cmd >all.log 2>&1` (file path required)
- Or **tee**: `cmd 2>&1 | tee run.log`
- Prefer existence checks (`test -e`, `command -v`) instead of running and hiding failures

## Enforcement

| Surface | Path (load) | SSOT |
| --- | --- | --- |
| Cursor hook | `.cursor/hooks/deny-stderr-devnull.sh` | `.agents/hooks/deny-stderr-devnull.sh` |
| Cursor rule | `.cursor/rules/no-stderr-devnull.mdc` | `.agents/rules/no-stderr-devnull.md` |
| Claude hook | `.claude/hooks/guard-shell.sh` | `.agents/hooks/guard-shell.sh` |
| Claude rule | `.claude/rules/no-stderr-devnull.md` | same rule SSOT |
| Detector | via hooks | `.agents/hooks/stderr/detect.py` |
| Lint | `make lint-shell` | `.agents/scripts/../` → `scripts/lint/` wrappers |

Config: `.claude/config/stderr-hooks.json` → `"preserve_stderr": true` (opt-out only if false).
Sync: `make sync-agents` / `bash .agents/scripts/sync-agent-rules.sh` + `sync-agent-hooks.sh`.
