"""Map endpoints enrich GeoJSON through pure app.geo helpers."""

from __future__ import annotations

import uuid
from typing import Any
from unittest.mock import patch

from sqlalchemy.orm import Session

from db.models import Cluster, Cultura, Municipio, ProducaoAgricola


def _mesh() -> tuple[dict[str, Any], dict[str, str]]:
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
    return geojson, {"310010": "Uberaba"}


def test_cluster_map_endpoint(db_session: Session) -> None:
    from fastapi.testclient import TestClient

    from app.http.app import create_app
    from app.http.deps import get_db_session

    cultura = Cultura(slug="soja", nome_display="Soja (em grão)")
    municipio = Municipio(nome="Uberaba", estado="MG")
    db_session.add_all([cultura, municipio])
    db_session.flush()
    run_id = uuid.uuid4()
    db_session.add(
        Cluster(
            municipio_id=municipio.id,
            cultura_id=cultura.id,
            algoritmo="kmeans",
            cluster_id=0,
            cluster_nome="perfil",
            run_id=run_id,
        )
    )
    db_session.flush()

    app = create_app()

    def _override_session() -> Session:
        yield db_session

    app.dependency_overrides[get_db_session] = _override_session
    client = TestClient(app)
    geojson, localidades = _mesh()
    with (
        patch("app.http.routes.maps.fetch_mg_geojson", return_value=geojson),
        patch("app.http.routes.maps.fetch_mg_localidades", return_value=localidades),
    ):
        response = client.get(
            "/api/clusters/map",
            params={
                "cultura_slug": "soja",
                "algoritmo": "kmeans",
                "run_id": str(run_id),
            },
        )
    assert response.status_code == 200
    payload = response.json()
    assert payload["municipio_count"] == 1
    assert payload["geojson"]["features"][0]["properties"]["cluster_nome"] == "perfil"
    assert payload["legend"]


def test_heat_map_predominante_endpoint(db_session: Session) -> None:
    from fastapi.testclient import TestClient

    from app.http.app import create_app
    from app.http.deps import get_db_session

    soja = Cultura(slug="soja", nome_display="Soja (em grão)")
    milho = Cultura(slug="milho", nome_display="Milho (em grão)")
    municipio = Municipio(nome="Uberaba", estado="MG")
    db_session.add_all([soja, milho, municipio])
    db_session.flush()
    db_session.add(
        ProducaoAgricola(
            municipio_id=municipio.id,
            cultura_id=soja.id,
            ano=2021,
            valor_producao=200.0,
        )
    )
    db_session.add(
        ProducaoAgricola(
            municipio_id=municipio.id,
            cultura_id=milho.id,
            ano=2021,
            valor_producao=50.0,
        )
    )
    db_session.flush()

    app = create_app()

    def _override_session() -> Session:
        yield db_session

    app.dependency_overrides[get_db_session] = _override_session
    client = TestClient(app)
    geojson, localidades = _mesh()
    with (
        patch("app.http.routes.maps.fetch_mg_geojson", return_value=geojson),
        patch("app.http.routes.maps.fetch_mg_localidades", return_value=localidades),
    ):
        response = client.get(
            "/api/mapa",
            params={"visao": "predominante", "variavel": "valor_producao", "ano": 2021},
        )
    assert response.status_code == 200
    payload = response.json()
    assert payload["visao"] == "predominante"
    assert payload["municipio_count"] == 1
    assert payload["geojson"]["features"][0]["properties"]["cultura_slug"] == "soja"
