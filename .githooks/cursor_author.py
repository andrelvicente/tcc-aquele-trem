"""Detect and remove Cursor agent git authorship."""

from __future__ import annotations

import re
import subprocess

CURSOR_EMAIL = "cursoragent@cursor.com"
_CURSOR_EMAIL = re.compile(rf"(?i){re.escape(CURSOR_EMAIL)}")
_CURSOR_NAME = re.compile(r"(?i)^(cursor agent|cursor\[bot\])$")
_TRAILER_LINE = re.compile(
    r"(?i)^(?:"
    r"co-authored-by:\s*cursor(?:\s|<).*"
    r"|co-authored-by:.*<cursoragent@cursor\.com>"
    r"|made-with:\s*cursor\s*"
    r"|made with \[cursor\]\(https://cursor\.com\)\s*"
    r")$"
)
_AUTHOR_FLAG = re.compile(
    r"""(?i)--author(?:=|\s+)(?P<value>'[^']*'|"[^"]*"|\S+)""",
)
_ENV_ASSIGN = re.compile(
    r"""(?i)\bGIT_(?:AUTHOR|COMMITTER)_(?:NAME|EMAIL)=(?P<value>'[^']*'|"[^"]*"|\S+)""",
)
_GIT_DASH_C = re.compile(
    r"""(?i)\bgit\s+-c\s+user\.(?:name|email)=(?P<value>'[^']*'|"[^"]*"|\S+)""",
)
_IDENT = re.compile(r"^(?P<name>.*) <(?P<email>[^>]*)> \d+")


def is_cursor_person(name: str, email: str) -> bool:
    """Return whether this name or email is the Cursor agent."""
    return _CURSOR_NAME.match(name.strip()) is not None or email.strip().lower() == CURSOR_EMAIL


def is_cursor_trailer(line: str) -> bool:
    """Return whether a commit-message line attributes the change to Cursor."""
    return _TRAILER_LINE.match(line.rstrip("\r\n")) is not None


def strip_cursor_trailers(message: str) -> str:
    """Remove Cursor co-author and Made-with lines from a commit message."""
    kept = [line for line in message.splitlines(keepends=True) if not is_cursor_trailer(line)]
    text = "".join(kept).rstrip("\r\n")
    if not text:
        return ""
    return text + ("\n" if message.endswith("\n") else "")


def parse_ident(raw: str) -> tuple[str, str]:
    """Split `git var` identity output into name and email."""
    match = _IDENT.match(raw.strip())
    if match is None:
        return "", ""
    return match.group("name"), match.group("email")


def read_ident(variable: str) -> tuple[str, str]:
    """Read `GIT_AUTHOR_IDENT` or `GIT_COMMITTER_IDENT` from git."""
    result = subprocess.run(
        ["git", "var", variable],
        check=True,
        capture_output=True,
        text=True,
    )
    return parse_ident(result.stdout)


def command_sets_cursor_author(command: str) -> bool:
    """Return whether a shell command would record Cursor as author or committer."""
    for pattern in (_AUTHOR_FLAG, _ENV_ASSIGN, _GIT_DASH_C):
        for match in pattern.finditer(command):
            value = _unquote(match.group("value"))
            if _CURSOR_EMAIL.search(value) or _CURSOR_NAME.match(value.strip()):
                return True
    lowered = command.lower()
    skips_hook = "--no-verify" in lowered or re.search(r"(^|\s)-n(\s|$)", command) is not None
    mentions_cursor = "cursoragent@cursor.com" in lowered or "co-authored-by: cursor" in lowered
    return "git" in lowered and "commit" in lowered and skips_hook and mentions_cursor


def _unquote(value: str) -> str:
    if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
        return value[1:-1]
    return value
