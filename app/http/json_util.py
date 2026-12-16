"""JSON helpers for API responses."""

from __future__ import annotations

import math
from typing import Any

import pandas as pd


def clean_value(value: object) -> object:
    """Convert NaN and non-finite floats to null-friendly None."""
    if value is None:
        return None
    if isinstance(value, bool):
        return value
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return None
        return value
    if isinstance(value, pd.Timestamp):
        return value.isoformat()
    if value is pd.NA or value is pd.NaT:
        return None
    if hasattr(value, "item") and not isinstance(value, (bytes, str)):
        try:
            return clean_value(value.item())
        except (ValueError, AttributeError):
            pass
    return value


def frame_records(frame: pd.DataFrame) -> list[dict[str, Any]]:
    """Serialize a DataFrame to JSON-safe row dicts."""
    if frame.empty:
        return []
    records: list[dict[str, Any]] = []
    for row in frame.to_dict(orient="records"):
        records.append({str(key): clean_value(value) for key, value in row.items()})
    return records
