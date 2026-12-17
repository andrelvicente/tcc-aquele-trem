"""Enriched GeoJSON endpoints for cluster and heat maps."""

from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.geo import (
    choropleth_breaks,
    fetch_mg_geojson,
    fetch_mg_localidades,
    format_valor_mapa,
    join_clusters_to_geojson,
    join_predominante_to_geojson,
    join_valores_to_geojson,
)
from app.http.deps import get_db_session, set_frame_cache
from app.http.errors import MAP_FAILURE, MESH_FAILURE, database_http_error
from app.http.json_util import frame_records
from app.queries.clusters import get_clusters_mg
from app.queries.producao import (
    get_anos_disponiveis,
    get_anos_predominante,
    get_cultura_predominante,
    get_producao_mapa,
)

router = APIRouter(tags=["maps"])

# Cartografia Cerrado editorial / Terra e Evidência (espelha frontend/src/cartography).
_CORES_CULTURA = {
    "soja": "#527B59",
    "milho": "#946719",
    "cana_de_acucar": "#B75B39",
    "cafe_arabica": "#873E29",
    "cafe_canephora": "#416D80",
}
_HEAT_COLORS = (
    "#E8EFE5",
    "#D0DFC9",
    "#A9C29E",
    "#7FA77C",
    "#527B59",
    "#356747",
    "#21483B",
)
_CLUSTER_COLORS = (
    "#21483B",
    "#B75B39",
    "#527B59",
    "#416D80",
    "#946719",
    "#7FA77C",
    "#873E29",
    "#356747",
    "#A9C29E",
    "#5A8BA3",
)
_MEDIDAS_SOMADAS = frozenset(
    {
        "quantidade_produzida",
        "area_plantada",
        "area_colhida",
        "valor_producao",
    }
)


def _cluster_palette(cluster_ids: list[int]) -> dict[int, str]:
    unique_ids = sorted(set(cluster_ids))
    return {
        cluster_id: _CLUSTER_COLORS[index % len(_CLUSTER_COLORS)]
        for index, cluster_id in enumerate(unique_ids)
    }


def _load_mesh() -> tuple[dict[str, Any], dict[str, str]]:
    try:
        return fetch_mg_geojson(), fetch_mg_localidades()
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=MESH_FAILURE) from exc


@router.get("/clusters/map")
def read_cluster_map(
    response: Response,
    cultura_slug: str = Query(...),
    algoritmo: str = Query(...),
    run_id: str = Query(...),
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return MG GeoJSON colored by agricultural cluster."""
    set_frame_cache(response)
    parsed = uuid.UUID(run_id)
    try:
        clusters = get_clusters_mg(
            session,
            cultura_slug=cultura_slug,
            algoritmo=algoritmo,
            run_id=parsed,
        )
    except SQLAlchemyError as exc:
        raise database_http_error() from exc

    geojson, localidades = _load_mesh()
    enriched = join_clusters_to_geojson(geojson, clusters, codarea_to_name=localidades)
    cluster_ids = [int(value) for value in clusters["cluster_id"].dropna().tolist()]
    palette = _cluster_palette(cluster_ids)
    legend: list[dict[str, str]] = []
    for cluster_id in sorted(palette):
        nomes = (
            clusters.loc[clusters["cluster_id"] == cluster_id, "cluster_nome"]
            .dropna()
            .head(1)
            .tolist()
        )
        label = str(nomes[0]) if nomes else f"Cluster {cluster_id}"
        legend.append({"color": palette[cluster_id], "label": label})

    return {
        "geojson": enriched,
        "legend": legend,
        "palette": {str(key): value for key, value in palette.items()},
        "municipio_count": int(clusters["municipio"].nunique()) if not clusters.empty else 0,
        "rows": frame_records(clusters),
    }


@router.get("/mapa/anos")
def read_mapa_anos(
    response: Response,
    visao: str = Query(..., pattern="^(predominante|uma)$"),
    cultura_slug: str | None = Query(None),
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return years available for the heat-map period filter."""
    set_frame_cache(response)
    try:
        if visao == "predominante":
            anos = get_anos_predominante(session)
        else:
            if not cultura_slug:
                raise HTTPException(status_code=400, detail="cultura_slug is required")
            anos = get_anos_disponiveis(session, cultura_slug=cultura_slug)
    except SQLAlchemyError as exc:
        raise database_http_error() from exc
    return {"anos": anos}


@router.get("/mapa")
def read_mapa(
    response: Response,
    visao: str = Query(..., pattern="^(predominante|uma)$"),
    variavel: str = Query(...),
    cultura_slug: str | None = Query(None),
    ano: int | None = Query(None),
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Return the heat-map GeoJSON for one crop or the predominant crop."""
    set_frame_cache(response)
    geojson, localidades = _load_mesh()

    if visao == "predominante":
        try:
            predominante = get_cultura_predominante(session, variavel=variavel, ano=ano)
        except (SQLAlchemyError, ValueError) as exc:
            if isinstance(exc, ValueError):
                raise HTTPException(status_code=400, detail=str(exc)) from exc
            raise HTTPException(status_code=503, detail=MAP_FAILURE) from exc

        enriched = join_predominante_to_geojson(
            geojson,
            predominante,
            codarea_to_name=localidades,
        )
        com_dado = int(predominante["cultura_slug"].notna().sum()) if not predominante.empty else 0
        count_map: dict[str, int] = {}
        if not predominante.empty:
            for slug, total in predominante["cultura_slug"].value_counts().items():
                count_map[str(slug)] = int(total)
        legend = []
        for slug, color in _CORES_CULTURA.items():
            legend.append({"slug": slug, "color": color, "count": count_map.get(slug, 0)})
        return {
            "visao": visao,
            "geojson": enriched,
            "legend": legend,
            "municipio_count": com_dado,
            "total_mg": None,
            "breaks": [],
            "heat_colors": list(_HEAT_COLORS),
            "rows": frame_records(predominante),
        }

    if not cultura_slug:
        raise HTTPException(status_code=400, detail="cultura_slug is required")
    try:
        valores = get_producao_mapa(
            session,
            cultura_slug=cultura_slug,
            variavel=variavel,
            ano=ano,
        )
    except (SQLAlchemyError, ValueError) as exc:
        if isinstance(exc, ValueError):
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        raise HTTPException(status_code=503, detail=MAP_FAILURE) from exc

    com_dado = int(valores["valor"].notna().sum()) if not valores.empty else 0
    breaks = choropleth_breaks(valores["valor"]) if com_dado else [0.0, 0.0]
    enriched = join_valores_to_geojson(geojson, valores, codarea_to_name=localidades)
    total_mg = None
    if variavel in _MEDIDAS_SOMADAS and com_dado:
        total_mg = format_valor_mapa(float(valores["valor"].sum()))
    return {
        "visao": visao,
        "geojson": enriched,
        "legend": [],
        "municipio_count": com_dado,
        "total_mg": total_mg,
        "breaks": breaks,
        "heat_colors": list(_HEAT_COLORS),
        "rows": frame_records(valores),
    }
