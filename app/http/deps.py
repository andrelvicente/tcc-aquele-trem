"""FastAPI dependencies for the HTTP adapter."""

from __future__ import annotations

from collections.abc import Generator

from fastapi import Response
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.constants import FRAME_CACHE_TTL
from app.database import get_app_engine
from db.session import get_session_factory


def get_engine() -> Engine:
    """Return the read role engine used by the HTTP process."""
    return get_app_engine()


def get_db_session() -> Generator[Session, None, None]:
    """Yield a request-scoped SQLAlchemy session."""
    factory = get_session_factory(get_engine())
    session = factory()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def set_frame_cache(response: Response) -> None:
    """Apply the dashboard frame cache TTL as an HTTP Cache-Control header."""
    response.headers["Cache-Control"] = f"public, max-age={FRAME_CACHE_TTL}"
