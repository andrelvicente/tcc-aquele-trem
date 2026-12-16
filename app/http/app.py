"""FastAPI application factory for the dashboard adapter."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.http.errors import unhandled_exception_handler
from app.http.routes import catalog, chat, clusters, home, maps, series


def create_app() -> FastAPI:
    """Build the HTTP API that wraps app.queries."""
    application = FastAPI(title="Aquele Trem API", version="1.0.0")
    application.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )
    application.add_exception_handler(Exception, unhandled_exception_handler)
    application.include_router(home.router, prefix="/api")
    application.include_router(catalog.router, prefix="/api")
    application.include_router(series.router, prefix="/api")
    application.include_router(clusters.router, prefix="/api")
    application.include_router(maps.router, prefix="/api")
    application.include_router(chat.router, prefix="/api")
    return application


app = create_app()
