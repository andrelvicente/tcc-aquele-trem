#!/usr/bin/env python3
"""Deny shell commands that record the Cursor agent as author or committer."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / ".githooks"))

from cursor_author import command_sets_cursor_author  # noqa: E402


def main() -> int:
    """Allow the command, or deny it when it would make Cursor a contributor."""
    try:
        payload = json.loads(sys.stdin.read() or "{}")
    except json.JSONDecodeError:
        sys.stdout.write('{"permission":"allow"}\n')
        return 0
    command = payload.get("command", "")
    if not isinstance(command, str) or not command_sets_cursor_author(command):
        sys.stdout.write('{"permission":"allow"}\n')
        return 0
    sys.stdout.write(
        json.dumps(
            {
                "permission": "deny",
                "user_message": (
                    "O agente do Cursor não pode ser autor nem committer deste repositório."
                ),
                "agent_message": (
                    "Commit with the human git identity already configured. "
                    "Do not set author, committer, or a Cursor co-author trailer, "
                    "and do not skip hooks with --no-verify."
                ),
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
