import pytest

from backend.src.routers import papers as papers_router
from backend.src.services.crossref import CrossrefResult
from backend.src.services.extraction import ExtractedData
from backend.src.services.gemini import GeminiResult


def stub_pdf_pipeline(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(
        papers_router,
        "extract_pdf",
        lambda _: ExtractedData(
            text="example text",
            pdf_title="Stub Title",
            pdf_author="Stub Author",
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
            title="Stub Title",
            authors=["Stub Author"],
            year=2026,
            topics=["Uploads"],
            abstract="Stub abstract.",
        ),
    )


def upload_file(client, name: str, content: bytes, content_type: str):
    return client.post(
        "/papers/upload",
        files={"file": (name, content, content_type)},
    )


def test_duplicate_filename_is_blocked(client, monkeypatch: pytest.MonkeyPatch) -> None:
    stub_pdf_pipeline(monkeypatch)

    first = upload_file(client, "same.pdf", b"%PDF-first", "application/pdf")
    assert first.status_code == 201

    duplicate = upload_file(client, "same.pdf", b"%PDF-second", "application/pdf")

    assert duplicate.status_code == 409
    assert duplicate.json()["detail"]["code"] == "duplicate_upload"
    assert duplicate.json()["detail"]["reason"] == "duplicate_filename"
    assert duplicate.json()["detail"]["fileName"] == "same.pdf"


def test_duplicate_content_is_blocked(client, monkeypatch: pytest.MonkeyPatch) -> None:
    stub_pdf_pipeline(monkeypatch)

    original = upload_file(client, "paper-a.pdf", b"%PDF-identical", "application/pdf")
    assert original.status_code == 201

    duplicate = upload_file(client, "paper-b.pdf", b"%PDF-identical", "application/pdf")

    assert duplicate.status_code == 409
    assert duplicate.json()["detail"]["code"] == "duplicate_upload"
    assert duplicate.json()["detail"]["reason"] == "duplicate_content"
    assert duplicate.json()["detail"]["fileName"] == "paper-b.pdf"
