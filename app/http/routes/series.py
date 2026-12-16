"""Historical series and prediction endpoints."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.http.deps import get_db_session, set_frame_cache
from app.http.errors import database_http_error
from app.http.json_util import frame_records
from app.queries.predicoes import get_modelos_disponiveis, get_predicoes
from app.queries.producao import get_serie_historica

router = APIRouter(tags=["series"])


@router.get("/series")
def read_series(
    response: Response,
    municipio_id: int = Query(...),
    cultura_id: int = Query(...),
    variavel: str = Query(...),
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return the PAM historical series for one municipality and crop."""
    set_frame_cache(response)
    try:
        frame = get_serie_historica(
            session,
            municipio_id=municipio_id,
            cultura_id=cultura_id,
            variavel=variavel,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except SQLAlchemyError as exc:
        raise database_http_error() from exc
    return {"rows": frame_records(frame)}


@router.get("/predicoes/modelos")
def read_modelos(
    response: Response,
    municipio_id: int = Query(...),
    cultura_id: int = Query(...),
    variavel: str = Query(...),
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return model names available for the selected combination."""
    set_frame_cache(response)
    try:
        modelos = get_modelos_disponiveis(
            session,
            municipio_id=municipio_id,
            cultura_id=cultura_id,
            variavel=variavel,
        )
    except SQLAlchemyError as exc:
        raise database_http_error() from exc
    return {"modelos": modelos}


@router.get("/predicoes")
def read_predicoes(
    response: Response,
    municipio_id: int = Query(...),
    cultura_id: int = Query(...),
    modelo: str = Query(...),
    variavel: str = Query(...),
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return predicted and actual values for one model run."""
    set_frame_cache(response)
    try:
        frame = get_predicoes(
            session,
            municipio_id=municipio_id,
            cultura_id=cultura_id,
            modelo=modelo,
            variavel=variavel,
        )
    except SQLAlchemyError as exc:
        raise database_http_error() from exc
    return {"rows": frame_records(frame)}
