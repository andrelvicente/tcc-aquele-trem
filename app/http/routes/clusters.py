"""Cluster table and run listing endpoints."""

from __future__ import annotations

import json
import uuid
from typing import Any

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.constants import CLUSTERING_REPORT_PATH
from app.http.deps import get_db_session, set_frame_cache
from app.http.errors import database_http_error
from app.http.json_util import frame_records
from app.queries.clusters import (
    count_clusters,
    get_cluster_run_ids,
    get_clusters_with_features,
)

router = APIRouter(prefix="/clusters", tags=["clusters"])


def _silhouette_from_report(*, cultura_slug: str, algoritmo: str) -> float | None:
    """Read the archived CP4 silhouette without recomputing clustering."""
    if not CLUSTERING_REPORT_PATH.exists():
        return None
    with CLUSTERING_REPORT_PATH.open(encoding="utf-8") as handle:
        report = json.load(handle)
    if not isinstance(report, dict):
        return None
    cultura_data = report.get("culturas", {}).get(cultura_slug, {})
    if not isinstance(cultura_data, dict):
        return None
    algo_data = cultura_data.get(algoritmo, {})
    if not isinstance(algo_data, dict):
        return None
    silhouette = algo_data.get("silhouette")
    return float(silhouette) if silhouette is not None else None


@router.get("/runs")
def read_runs(
    response: Response,
    cultura_slug: str = Query(...),
    algoritmo: str = Query(...),
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return clustering run ids for a crop and algorithm, newest first."""
    set_frame_cache(response)
    try:
        run_ids = get_cluster_run_ids(
            session,
            cultura_slug=cultura_slug,
            algoritmo=algoritmo,
        )
    except SQLAlchemyError as exc:
        raise database_http_error() from exc
    return {"run_ids": [str(item) for item in run_ids]}


@router.get("/table")
def read_table(
    response: Response,
    cultura_slug: str = Query(...),
    algoritmo: str = Query(...),
    run_id: str = Query(...),
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return the cluster feature table and summary metrics."""
    set_frame_cache(response)
    parsed = uuid.UUID(run_id)
    try:
        frame = get_clusters_with_features(
            session,
            cultura_slug=cultura_slug,
            algoritmo=algoritmo,
            run_id=parsed,
        )
        cluster_count = count_clusters(
            session,
            cultura_slug=cultura_slug,
            algoritmo=algoritmo,
            run_id=parsed,
        )
    except SQLAlchemyError as exc:
        raise database_http_error() from exc

    summary = (
        frame.groupby(["cluster_id", "cluster_nome"], dropna=False)
        .agg(
            municipios=("municipio", "count"),
            produtividade_media=("produtividade_media", "mean"),
            cagr=("cagr", "mean"),
            area_media=("area_media", "mean"),
        )
        .reset_index()
        if not frame.empty
        else frame
    )
    return {
        "rows": frame_records(frame),
        "summary": frame_records(summary),
        "cluster_count": cluster_count,
        "municipio_count": int(len(frame)),
        "silhouette": _silhouette_from_report(cultura_slug=cultura_slug, algoritmo=algoritmo),
    }
