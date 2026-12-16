"""Chat HTTP endpoints wrap RAGQueryEngine without leaking exceptions."""

from __future__ import annotations

from typing import Any
from unittest.mock import MagicMock, patch

from app.errors import CHAT_FAILURE


def test_chat_status_reports_missing_key() -> None:
    from fastapi.testclient import TestClient

    from app.http.app import create_app

    settings = MagicMock()
    settings.llm_provider = "openai"
    settings.openai_api_key = ""
    settings.resolved_llm_model = "gpt-4o-mini"

    with patch("app.http.routes.chat.get_rag_settings", return_value=settings):
        client = TestClient(create_app())
        response = client.get("/api/chat/status")

    assert response.status_code == 200
    payload = response.json()
    assert payload["configured"] is False
    assert "OPENAI_API_KEY" in payload["provider_label"]
    assert "Glossário" in payload["caption"]


def test_chat_ask_returns_engine_payload() -> None:
    from fastapi.testclient import TestClient

    from app.http.app import create_app
    from app.http.deps import get_db_session
    from rag.query.engine import RAGResponse
    from rag.query.intent import QueryIntent

    intent = QueryIntent(
        intent="valor_pontual",
        variavel="quantidade_produzida",
        cultura_slugs=["soja"],
        ano=2021,
        confianca=0.9,
    )
    fake = RAGResponse(
        answer="produção 10",
        sources=[],
        intent=intent,
        facts=None,
        modo="ferramenta",
        sugestoes=("Uberaba",),
        log_id=7,
    )
    engine = MagicMock()
    engine.ask.return_value = fake

    app = create_app()

    def _override_session() -> Any:
        yield MagicMock()

    app.dependency_overrides[get_db_session] = _override_session
    with patch("app.http.routes.chat.RAGQueryEngine", return_value=engine):
        client = TestClient(app)
        response = client.post(
            "/api/chat",
            json={"question": "produção de soja em Uberaba", "previous_intent": None},
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["answer"] == "produção 10"
    assert payload["log_id"] == 7
    assert payload["sugestoes"] == ["Uberaba"]
    engine.ask.assert_called_once()


def test_chat_ask_hides_exception() -> None:
    from fastapi.testclient import TestClient

    from app.http.app import create_app
    from app.http.deps import get_db_session

    engine = MagicMock()
    engine.ask.side_effect = RuntimeError("driver boom")

    app = create_app()

    def _override_session() -> Any:
        yield MagicMock()

    app.dependency_overrides[get_db_session] = _override_session
    with patch("app.http.routes.chat.RAGQueryEngine", return_value=engine):
        client = TestClient(app)
        response = client.post("/api/chat", json={"question": "oi"})

    assert response.status_code == 200
    payload = response.json()
    assert payload["answer"] == CHAT_FAILURE
    assert "boom" not in payload["answer"]
