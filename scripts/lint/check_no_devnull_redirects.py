#!/usr/bin/env python3
"""Lint shell sources / Makefile for forbidden /dev/null silencing (incremental)."""
from __future__ import annotations

import re
import sys
from pathlib import Path

stderr_devnull = re.compile(
    r"2\s*>>?\s*/dev/null|&>\s*/dev/null|>\s*&\s*/dev/null",
    re.IGNORECASE,
)
stdout_devnull = re.compile(r"(?:^|[^\w=])>\s*/dev/null|>>\s*/dev/null")
curl_devnull = re.compile(r"curl\b[^;\n]*-o\s+/dev/null", re.IGNORECASE)


def is_shell(path: Path) -> bool:
    if path.suffix in {".sh", ".bash"}:
        return True
    if path.name in {"Makefile", "makefile", "GNUmakefile"}:
        return True
    try:
        first = path.read_text(encoding="utf-8", errors="replace").splitlines()[:1]
    except OSError:
        return False
    return bool(first and first[0].startswith("#!") and ("bash" in first[0] or "sh" in first[0]))


def line_is_comment_only(line: str) -> bool:
    stripped = line.lstrip()
    return stripped.startswith("#") or stripped.startswith("//")


def allowlisted(line: str) -> bool:
    return "shellcheck source=/dev/null" in line


def check_paths(paths: list[Path]) -> list[str]:
    failures: list[str] = []
    for path in paths:
        if not path.is_file() or not is_shell(path):
            continue
        try:
            lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
        except OSError as exc:
            failures.append(f"{path}: read error: {exc}")
            continue
        for idx, line in enumerate(lines, start=1):
            if line_is_comment_only(line) or allowlisted(line):
                continue
            if stderr_devnull.search(line) or stdout_devnull.search(line) or curl_devnull.search(line):
                failures.append(
                    f"{path}:{idx}: forbidden /dev/null redirect — use a log file or tee"
                )
    return failures


def main() -> int:
    paths = [Path(p) for p in sys.argv[1:]]
    if not paths:
        print("check-no-devnull-redirects: no files (nothing to check)", file=sys.stderr)
        return 0
    failures = check_paths(paths)
    if failures:
        print(
            "check-no-devnull-redirects: FAILED (fix touched files; do not silence streams)",
            file=sys.stderr,
        )
        for item in failures:
            print(item, file=sys.stderr)
        return 1
    print("check-no-devnull-redirects: OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
