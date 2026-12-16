"""Enriched GeoJSON helpers stay keyed by crop, algorithm and run."""

from __future__ import annotations

import inspect

import pandas as pd

from app.constants import FRAME_CACHE_TTL
from app.geo import (
    cached_cluster_geojson,
    cached_predominante_geojson,
    cached_valor_geojson,
    choropleth_breaks,
    join_predominante_to_geojson,
    join_valores_to_geojson,
)


def test_frame_cache_ttl_matches_http_header() -> None:
    assert FRAME_CACHE_TTL == 300


def test_cluster_geojson_names_the_run() -> None:
    parameters = list(inspect.signature(cached_cluster_geojson).parameters)
    assert parameters[:3] == ["cultura_slug", "algoritmo", "run_id"]

    geojson = {"type": "FeatureCollection", "features": []}
    clusters = pd.DataFrame(columns=["municipio", "cluster_id", "cluster_nome", "algoritmo"])
    enriched = cached_cluster_geojson("soja", "kmeans", "run-a", geojson, clusters, {})
    assert enriched["features"] == []


def test_valor_geojson_names_the_period() -> None:
    parameters = list(inspect.signature(cached_valor_geojson).parameters)
    assert parameters[:3] == ["cultura_slug", "variavel", "ano"]


def test_join_leaves_missing_municipality_null() -> None:
    geojson = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {"codarea": "310010"},
                "geometry": {"type": "Polygon", "coordinates": []},
            }
        ],
    }
    valores = pd.DataFrame({"municipio": ["Outro"], "valor": [1.0]})
    enriched = join_valores_to_geojson(geojson, valores, codarea_to_name={"310010": "Uberaba"})
    assert enriched["features"][0]["properties"]["valor"] is None


def test_choropleth_breaks_handle_empty() -> None:
    assert choropleth_breaks(pd.Series(dtype="float64")) == [0.0, 1.0]


def test_predominante_join_keeps_slug() -> None:
    geojson = {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {"codarea": "310010"},
                "geometry": {"type": "Polygon", "coordinates": []},
            }
        ],
    }
    predominante = pd.DataFrame(
        {
            "municipio": ["Uberaba"],
            "cultura_slug": ["soja"],
            "cultura": ["Soja"],
            "valor": [10.0],
        }
    )
    enriched = join_predominante_to_geojson(
        geojson,
        predominante,
        codarea_to_name={"310010": "Uberaba"},
    )
    assert enriched["features"][0]["properties"]["cultura_slug"] == "soja"
    assert (
        cached_predominante_geojson(
            "valor_producao",
            "2021",
            geojson,
            predominante,
            {"310010": "Uberaba"},
        )["features"][0]["properties"]["cultura"]
        == "Soja"
    )
