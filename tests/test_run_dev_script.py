from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RUNNER = ROOT / "scripts" / "run-dev.sh"


def test_run_dev_script_is_available_for_local_startup() -> None:
    assert RUNNER.exists()
    assert os.access(RUNNER, os.X_OK)

    content = RUNNER.read_text()
    assert "uv run uvicorn backend.src.main:app" in content
    assert "npm run dev" in content
    assert 'export GEMINI_API_KEY="${GEMINI_API_KEY:-}"' in content
    assert 'CROSSREF_MAILTO="${CROSSREF_MAILTO:-paperx@example.com}"' in content
    assert "YOUR_GEMINI_API_KEY" not in content
    assert "paperx@example.com" in content


def test_guidance_uses_runner_without_inline_secrets() -> None:
    readme = (ROOT / "README.md").read_text()
    contribute = (ROOT / "Docs" / "Guidances" / "CONTRIBUTE.md").read_text()

    assert "./scripts/run-dev.sh" in readme
    assert "./scripts/run-dev.sh" in contribute
    assert "YOUR_GEMINI_API_KEY" not in readme + contribute
