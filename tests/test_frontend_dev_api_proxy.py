from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_frontend_service_uses_same_origin_api_base() -> None:
    content = (ROOT / "frontend/src/services/papers.ts").read_text()
    assert "const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';" in content


def test_graph_service_uses_same_origin_api_base() -> None:
    content = (ROOT / "frontend/src/services/graph.ts").read_text()
    assert "const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';" in content


def test_vite_config_proxies_api_requests_to_backend() -> None:
    content = (ROOT / "frontend/vite.config.ts").read_text()
    assert "proxy:" in content
    assert "'/api'" in content or '"/api"' in content
    assert "http://localhost:8000" in content
