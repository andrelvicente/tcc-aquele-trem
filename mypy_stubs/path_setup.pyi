"""Stub for the top-level name Streamlit uses on Community Cloud.

``streamlit run app/main.py`` puts ``app/`` on ``sys.path``, so the pages
import ``path_setup`` and load ``app/path_setup.py``. Mypy sees the package
``app`` from the repository root and does not give that file the top-level name.
"""

_ROOT_STR: str
