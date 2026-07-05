import pytest

from backend.src.routers import papers as papers_router
from backend.src.services.crossref import CrossrefResult
from backend.src.services.extraction import ExtractedData
from backend.src.services.gemini import GeminiResult


def test_uploaded_pdf_record_can_be_retrieved(
    client, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        papers_router,
        "extract_pdf",
        lambda _: ExtractedData(
            text="retrieval text",
            pdf_title="Retrieval Title",
            pdf_author="Retrieval Author",
            pdf_doi=None,
        ),
    )
    monkeypatch.setattr(
        papers_router,
        "query_crossref",
        lambda **_: CrossrefResult(matched=False),
    )
    monkeypatch.setattr(
        papers_router,
        "enrich_with_gemini",
        lambda **_: GeminiResult(
            title="Retrieval Title",
            authors=["Retrieval Author"],
            year=2025,
            topics=["Uploads"],
            abstract="Retrieval abstract.",
        ),
    )

    created = client.post(
        "/papers/upload",
        files={"file": ("retrieval.pdf", b"%PDF-retrieval", "application/pdf")},
    )
    assert created.status_code == 201

    paper = created.json()[0]
    fetched = client.get(f"/papers/{paper['id']}")

    assert fetched.status_code == 200
    payload = fetched.json()
    assert payload["id"] == paper["id"]
    assert payload["originalFilename"] == "retrieval.pdf"
    assert payload["title"] == "Retrieval Title"
