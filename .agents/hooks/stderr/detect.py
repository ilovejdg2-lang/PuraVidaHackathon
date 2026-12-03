#!/usr/bin/env python3
"""Shared detector: block commands that discard streams to /dev/null (or bare fold).

SSOT: .agents/hooks/stderr/detect.py
Used by Cursor / Claude adapters and make lint-shell.
Exit 0 = allow, 2 = deny.
"""
from __future__ import annotations

import argparse
import re
import sys


SILENCE = [
    re.compile(r"(^|[^A-Za-z0-9])2\s*>>?\s*/dev/null\b"),
    re.compile(r"&>\s*>?\s*/dev/null\b"),
    re.compile(r">&\s*/dev/null\b"),
]

ORDERED_BOTH_NULL = re.compile(r"(^|[^0-9&>])1?>>?\s*/dev/null\b\s+2>&1")

BARE_STDOUT_NULL = re.compile(r"(^|[^0-9&>])1?>>?\s*/dev/null\b")

BARE_FOLD = re.compile(r"2\s*>&\s*1")
HAS_FILE_SINK = re.compile(
    r"""(?:^|[\s;|&])(?:>>?|>\|)\s*(?!['"]?/dev/null)['"]?(?:\./|\.\./|/|\$|[A-Za-z0-9_./-])\S*"""
)
HAS_TEE_FILE = re.compile(
    r"\|\s*tee(?:\s+-a)?\s+(?!/dev/null)(\./|\.\./|/|[A-Za-z0-9_./-])\S*"
)
HAS_STDERR_FILE = re.compile(
    r"2\s*>>?\s*(?!&|/dev/null)(\./|\.\./|/|[A-Za-z0-9_./-])\S*"
)

EXECUTOR = re.compile(
    r"(^|[^A-Za-z0-9_-])(eval|xargs|(ba|z|k)?sh\s+-c|\$\(|`)"
)

SCRIPT_INVOKE = re.compile(
    r"(?:^|[\s;&|])(?:ba|z|k)?sh\s+(?:-[^\s]+\s+)?([^\s;|&]+\.sh)\b"
)


def strip_quoted_spans(s: str) -> str:
    out: list[str] = []
    q = ""
    i = 0
    n = len(s)
    while i < n:
        c = s[i]
        if not q:
            if c in "'\"":
                q = c
            elif c == "\\" and i + 1 < n:
                out.append(c)
                out.append(s[i + 1])
                i += 2
                continue
            else:
                out.append(c)
        else:
            if c == "\\" and q == '"' and i + 1 < n:
                i += 1
            elif c == q:
                q = ""
        i += 1
    return "".join(out)


def scan_text(command: str) -> str:
    if EXECUTOR.search(command):
        return command
    return strip_quoted_spans(command)


def scan_script_file(command: str) -> str:
    m = SCRIPT_INVOKE.search(command)
    if not m:
        return ""
    try:
        with open(m.group(1), "r", encoding="utf-8") as fh:
            return fh.read()
    except OSError:
        return ""


def deny_reason(command: str) -> str | None:
    if not command or not command.strip():
        return None
    scan = scan_text(command) + "\n" + scan_script_file(command)

    for pat in SILENCE:
        if pat.search(scan):
            return (
                "stderr redirect to /dev/null is forbidden. "
                "Use a log file (cmd >all.log with folded stderr) or tee to a file."
            )

    if ORDERED_BOTH_NULL.search(scan):
        return (
            "Redirecting to /dev/null discards the answer — forbidden. "
            "Use a log file (cmd >all.log with folded stderr) or tee to a file."
        )

    if BARE_STDOUT_NULL.search(scan):
        return (
            "stdout redirect to /dev/null is forbidden. "
            "Use a log file (cmd >all.log with folded stderr) or tee to a file."
        )

    if BARE_FOLD.search(scan):
        if not (
            HAS_FILE_SINK.search(scan)
            or HAS_TEE_FILE.search(scan)
            or HAS_STDERR_FILE.search(scan)
        ):
            return (
                "bare stderr fold without a log sink is forbidden. "
                "Use cmd >all.log with folded stderr, or pipe through tee to a file."
            )

    return None


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--command", "-c", help="Command string to check")
    p.add_argument(
        "--stdin-command",
        action="store_true",
        help="Read raw command text from stdin",
    )
    args = p.parse_args(argv)

    if args.command is not None:
        cmd = args.command
    elif args.stdin_command:
        cmd = sys.stdin.read()
    else:
        p.error("provide --command or --stdin-command")

    reason = deny_reason(cmd)
    if reason:
        print(f"BLOCKED: {reason}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
