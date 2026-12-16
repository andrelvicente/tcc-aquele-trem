"""HTTP package imports without Streamlit."""

from __future__ import annotations

import importlib

from fastapi.testclient import TestClient


def test_http_app_imports_without_streamlit() -> None:
    module = importlib.import_module("app.http.app")
    assert "streamlit" not in module.__dict__
    client = TestClient(module.create_app())
    response = client.get("/api/home")
    assert response.status_code == 200
    assert response.json()["title"] == "Aquele Trem"
    assert client.get("/api/chat/status").status_code == 200
