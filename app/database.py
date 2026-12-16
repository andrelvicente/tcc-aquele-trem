"""Application database helpers."""

from __future__ import annotations

from sqlalchemy.engine import Engine

from db.base import get_engine
from db.config import get_app_database_url


def get_app_engine() -> Engine:
    """Return the SQLAlchemy engine for the read role."""
    return get_engine(get_app_database_url())
