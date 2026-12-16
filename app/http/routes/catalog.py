"""Catalog of filters shared by the dashboard screens."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Response
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.constants import (
    ALGO_DBSCAN,
    ALGO_KMEANS,
    ALGO_LABELS,
    MODEL_LABELS,
    PRODUCAO_VARIABLES,
    TARGET_VARIABLE,
    TRAIN_CUTOFF_YEAR,
)
from app.http.deps import get_db_session, set_frame_cache
from app.http.errors import database_http_error
from app.queries.clusters import get_culturas
from app.queries.municipios import get_municipios_mg

router = APIRouter(tags=["catalog"])


@router.get("/catalog")
def read_catalog(
    response: Response,
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return crops, municipalities and shared filter labels."""
    set_frame_cache(response)
    try:
        culturas = get_culturas(session)
        municipios = get_municipios_mg(session)
    except SQLAlchemyError as exc:
        raise database_http_error() from exc

    return {
        "culturas": [
            {"id": cultura_id, "slug": slug, "nome_display": nome}
            for cultura_id, slug, nome in culturas
        ],
        "municipios": [{"id": municipio_id, "nome": nome} for municipio_id, nome in municipios],
        "producao_variables": dict(PRODUCAO_VARIABLES),
        "target_variable": TARGET_VARIABLE,
        "model_labels": dict(MODEL_LABELS),
        "algoritmos": [
            {"id": ALGO_KMEANS, "label": ALGO_LABELS[ALGO_KMEANS]},
            {"id": ALGO_DBSCAN, "label": ALGO_LABELS[ALGO_DBSCAN]},
        ],
        "train_cutoff_year": TRAIN_CUTOFF_YEAR,
    }
