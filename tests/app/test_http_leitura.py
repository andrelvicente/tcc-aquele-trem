"""HTTP read endpoints call app.queries without importing Streamlit."""

from __future__ import annotations

import importlib
import math

from sqlalchemy.orm import Session

from db.models import Cultura, Municipio, ProducaoAgricola


def test_http_package_does_not_import_streamlit() -> None:
    module = importlib.import_module("app.http")
    assert "streamlit" not in module.__dict__
    assert "streamlit" not in importlib.import_module("app.http.app").__dict__
    assert "streamlit" not in importlib.import_module("app.http.deps").__dict__


def test_home_endpoint_returns_defense_copy() -> None:
    from fastapi.testclient import TestClient

    from app.http.app import create_app

    client = TestClient(create_app())
    response = client.get("/api/home")
    assert response.status_code == 200
    payload = response.json()
    assert payload["title"] == "Aquele Trem"
    assert "5457" in payload["source_label"]
    assert payload["cache_control_seconds"] == 300


def test_catalog_and_series_use_queries(db_session: Session) -> None:
    from fastapi.testclient import TestClient

    from app.http.app import create_app
    from app.http.deps import get_db_session

    cultura = Cultura(slug="soja", nome_display="Soja (em grão)")
    municipio = Municipio(nome="Uberaba", estado="MG")
    db_session.add_all([cultura, municipio])
    db_session.flush()
    db_session.add(
        ProducaoAgricola(
            municipio_id=municipio.id,
            cultura_id=cultura.id,
            ano=2021,
            quantidade_produzida=120.5,
        )
    )
    db_session.flush()

    app = create_app()

    def _override_session() -> Session:
        yield db_session

    app.dependency_overrides[get_db_session] = _override_session
    client = TestClient(app)

    catalog = client.get("/api/catalog")
    assert catalog.status_code == 200
    body = catalog.json()
    assert any(item["slug"] == "soja" for item in body["culturas"])
    assert any(item["id"] == municipio.id for item in body["municipios"])
    assert body["train_cutoff_year"] >= 2010
    assert "quantidade_produzida" in body["producao_variables"]

    series = client.get(
        "/api/series",
        params={
            "municipio_id": municipio.id,
            "cultura_id": cultura.id,
            "variavel": "quantidade_produzida",
        },
    )
    assert series.status_code == 200
    rows = series.json()["rows"]
    assert rows == [{"ano": 2021, "valor": 120.5}]


def test_predicoes_and_clusters_table(db_session: Session) -> None:
    import uuid

    from fastapi.testclient import TestClient

    from app.http.app import create_app
    from app.http.deps import get_db_session
    from db.models import Cluster, FeaturesMl, Predicao

    cultura = Cultura(slug="milho", nome_display="Milho (em grão)")
    municipio = Municipio(nome="Patos de Minas", estado="MG")
    db_session.add_all([cultura, municipio])
    db_session.flush()
    run_id = uuid.uuid4()
    db_session.add(
        Predicao(
            municipio_id=municipio.id,
            cultura_id=cultura.id,
            modelo="persistence",
            variavel="quantidade_produzida",
            ano=2020,
            valor_real=10.0,
            valor_previsto=9.0,
            run_id=run_id,
        )
    )
    db_session.add(
        Cluster(
            municipio_id=municipio.id,
            cultura_id=cultura.id,
            algoritmo="kmeans",
            cluster_id=0,
            cluster_nome="teste",
            run_id=run_id,
        )
    )
    db_session.add(
        FeaturesMl(
            municipio_id=municipio.id,
            cultura_id=cultura.id,
            produtividade_media=1.0,
            cagr=0.1,
            volatilidade=0.2,
            cv=0.3,
            area_media=4.0,
            valor_medio=5.0,
        )
    )
    db_session.flush()

    app = create_app()

    def _override_session() -> Session:
        yield db_session

    app.dependency_overrides[get_db_session] = _override_session
    client = TestClient(app)

    modelos = client.get(
        "/api/predicoes/modelos",
        params={
            "municipio_id": municipio.id,
            "cultura_id": cultura.id,
            "variavel": "quantidade_produzida",
        },
    )
    assert modelos.status_code == 200
    assert modelos.json()["modelos"] == ["persistence"]

    predicoes = client.get(
        "/api/predicoes",
        params={
            "municipio_id": municipio.id,
            "cultura_id": cultura.id,
            "modelo": "persistence",
            "variavel": "quantidade_produzida",
        },
    )
    assert predicoes.status_code == 200
    assert predicoes.json()["rows"] == [{"ano": 2020, "valor_real": 10.0, "valor_previsto": 9.0}]

    runs = client.get(
        "/api/clusters/runs",
        params={"cultura_slug": "milho", "algoritmo": "kmeans"},
    )
    assert runs.status_code == 200
    assert runs.json()["run_ids"] == [str(run_id)]

    table = client.get(
        "/api/clusters/table",
        params={
            "cultura_slug": "milho",
            "algoritmo": "kmeans",
            "run_id": str(run_id),
        },
    )
    assert table.status_code == 200
    payload = table.json()
    assert payload["cluster_count"] == 1
    assert payload["rows"][0]["municipio"] == "Patos de Minas"
    assert math.isclose(payload["rows"][0]["cagr"], 0.1)
