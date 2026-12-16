"""Fail when a commit in the given range lists the Cursor agent as a contributor."""

from __future__ import annotations

import subprocess
import sys

from cursor_author import is_cursor_person, is_cursor_trailer

_RECORD = "\x1e"
_FIELD = "\x1f"


def main(argv: list[str]) -> int:
    """Check commits selected by the git revisions in argv, or all of HEAD."""
    revisions = argv[1:] or ["HEAD"]
    result = subprocess.run(
        [
            "git",
            "log",
            *revisions,
            f"--format=%H{_FIELD}%an{_FIELD}%ae{_FIELD}%cn{_FIELD}%ce{_FIELD}%B{_RECORD}",
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    problems: list[str] = []
    for record in result.stdout.split(_RECORD):
        if not record.strip():
            continue
        sha, author, author_email, committer, committer_email, body = record.split(_FIELD, 5)
        reasons: list[str] = []
        if is_cursor_person(author, author_email):
            reasons.append("autor")
        if is_cursor_person(committer, committer_email):
            reasons.append("committer")
        if any(is_cursor_trailer(line) for line in body.splitlines()):
            reasons.append("coautor")
        if reasons:
            problems.append(f"{sha} ({', '.join(reasons)})")
    if problems:
        sys.stderr.write("O agente do Cursor não pode ser contribuidor deste repositório:\n")
        for problem in problems:
            sys.stderr.write(f"- {problem}\n")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
