"""Strip Cursor trailers and reject a Cursor author or committer."""

from __future__ import annotations

import sys
from pathlib import Path

from cursor_author import is_cursor_person, read_ident, strip_cursor_trailers

_REJECTION = (
    "O agente do Cursor não pode ser autor nem committer deste repositório.\n"
)


def main(argv: list[str]) -> int:
    """Edit the commit message file given by git and reject a Cursor identity."""
    if len(argv) != 2:
        sys.stderr.write("commit-msg: caminho da mensagem ausente\n")
        return 1
    message_path = Path(argv[1])
    original = message_path.read_text(encoding="utf-8")
    message_path.write_text(strip_cursor_trailers(original), encoding="utf-8")
    for variable, role in (
        ("GIT_AUTHOR_IDENT", "autor"),
        ("GIT_COMMITTER_IDENT", "committer"),
    ):
        name, email = read_ident(variable)
        if is_cursor_person(name, email):
            sys.stderr.write(f"{_REJECTION}Papel recusado: {role}.\n")
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
