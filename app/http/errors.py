"""HTTP error mapping. Diagnostics stay in the log."""

from __future__ import annotations

import logging

from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.errors import CHAT_FAILURE

logger = logging.getLogger(__name__)

DATABASE_FAILURE = "Não foi possível carregar os dados agora."
MAP_FAILURE = "Não foi possível carregar o mapa de calor."
MESH_FAILURE = "Não foi possível carregar a malha municipal de MG."


def database_http_error() -> HTTPException:
    """Log the active exception and return a fixed Portuguese error."""
    logger.exception("Database request failed")
    return HTTPException(status_code=503, detail=DATABASE_FAILURE)


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Never return a traceback or driver message to the client."""
    del request
    if isinstance(exc, SQLAlchemyError):
        logger.exception("Unhandled database error")
        return JSONResponse(status_code=503, content={"detail": DATABASE_FAILURE})
    logger.exception("Unhandled API error")
    return JSONResponse(status_code=500, content={"detail": CHAT_FAILURE})
