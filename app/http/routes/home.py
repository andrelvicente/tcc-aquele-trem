"""Home copy endpoint."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Response

from app.constants import FRAME_CACHE_TTL
from app.home_content import defense_home
from app.http.deps import set_frame_cache

router = APIRouter(tags=["home"])


@router.get("/home")
def read_home(response: Response) -> dict[str, Any]:
    """Return the defense landing facts as JSON."""
    set_frame_cache(response)
    home = defense_home()
    return {
        "title": home.title,
        "subtitle": home.subtitle,
        "pitch": home.pitch,
        "source_label": home.source_label,
        "period": home.period,
        "mg_municipios": home.mg_municipios,
        "sudeste_municipios": home.sudeste_municipios,
        "sudeste_registros": home.sudeste_registros,
        "culturas": home.culturas,
        "crop_names": list(home.crop_names),
        "unit_of_analysis": home.unit_of_analysis,
        "stack": [{"layer": item.layer, "technologies": item.technologies} for item in home.stack],
        "architecture_notes": list(home.architecture_notes),
        "reproduction_steps": list(home.reproduction_steps),
        "pages": [{"name": page.name, "summary": page.summary} for page in home.pages],
        "demo_pages": list(home.demo_pages),
        "hypotheses": list(home.hypotheses),
        "cache_control_seconds": FRAME_CACHE_TTL,
    }
