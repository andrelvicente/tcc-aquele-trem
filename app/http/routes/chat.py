"""RAG chat endpoints."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.errors import chat_failure_message
from app.http.deps import get_db_session
from app.http.errors import database_http_error
from rag.config import get_rag_settings
from rag.query.engine import RAGQueryEngine, RAGResponse
from rag.query.intent import QueryIntent

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    """Question payload. previous_intent carries slots from the last turn."""

    question: str = Field(min_length=1)
    previous_intent: dict[str, Any] | None = None


class FeedbackRequest(BaseModel):
    """Thumbs value for one logged question. No personal data."""

    log_id: int
    value: int = Field(..., ge=-1, le=1)


def _rag_configured() -> tuple[bool, str]:
    settings = get_rag_settings()
    if settings.llm_provider == "openai":
        if settings.openai_api_key:
            return True, f"OpenAI ({settings.resolved_llm_model})"
        return False, "Defina OPENAI_API_KEY no arquivo .env"
    if settings.gemini_api_key:
        return True, f"Gemini ({settings.resolved_llm_model})"
    return False, "Defina GEMINI_API_KEY no arquivo .env"


def _format_sources(response: RAGResponse) -> list[str]:
    formatted: list[str] = []
    for source in response.sources:
        formatted.append(
            f"{source.municipio}/{source.estado} — {source.cultura}: {source.excerpt[:180]}..."
        )
    return formatted


def _facts_rows(response: RAGResponse) -> list[dict[str, object]] | None:
    if response.facts is None or not response.facts.linhas:
        return None
    columns = response.facts.colunas
    return [{column: row.get(column) for column in columns} for row in response.facts.linhas]


@router.get("/status")
def read_status() -> dict[str, Any]:
    """Return whether the configured LLM provider has an API key."""
    configured, label = _rag_configured()
    return {
        "configured": configured,
        "provider_label": label,
        "caption": (
            "Números vêm das ferramentas SQL. O LLM só narra documentos."
            if configured
            else (
                "Sem chave de LLM: produção, ranking, totais e comparações respondem pelo banco. "
                "Glossário e perfil narrativo ficam desligados."
            )
        ),
    }


@router.post("")
def ask_chat(
    payload: ChatRequest,
    session: Session = Depends(get_db_session),
) -> dict[str, Any]:
    """Answer a natural-language question through the existing RAG engine."""
    previous: QueryIntent | None = None
    if payload.previous_intent is not None:
        previous = QueryIntent.model_validate(payload.previous_intent)
    try:
        response = RAGQueryEngine(session).ask(payload.question, previous_intent=previous)
    except Exception:
        return {
            "answer": chat_failure_message(),
            "sources": [],
            "intent": None,
            "facts": None,
            "modo": "recusa",
            "sugestoes": [],
            "log_id": None,
        }

    return {
        "answer": response.answer,
        "sources": _format_sources(response),
        "intent": None if response.intent is None else response.intent.model_dump(mode="json"),
        "facts": _facts_rows(response),
        "modo": response.modo,
        "sugestoes": list(response.sugestoes),
        "log_id": response.log_id,
    }


@router.post("/feedback")
def set_feedback(
    payload: FeedbackRequest,
    session: Session = Depends(get_db_session),
) -> dict[str, str]:
    """Store a thumbs value on the question log."""
    if payload.value == 0:
        raise HTTPException(status_code=400, detail="feedback value must be -1 or 1")
    try:
        session.execute(
            text("UPDATE rag_query_log SET feedback = :value WHERE id = :log_id"),
            {"value": payload.value, "log_id": payload.log_id},
        )
    except SQLAlchemyError as exc:
        raise database_http_error() from exc
    return {"status": "ok"}
